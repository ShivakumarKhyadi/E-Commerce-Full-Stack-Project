package com.ecommerce.service.impl;

import com.ecommerce.dto.OrderDTO;
import com.ecommerce.dto.OrderItemDTO;
import com.ecommerce.dto.PagedResponse;
import com.ecommerce.dto.PlaceOrderRequest;
import com.ecommerce.entity.*;
import com.ecommerce.entity.enums.OrderStatus;
import com.ecommerce.exception.BadRequestException;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.*;
import com.ecommerce.service.OrderService;
import com.ecommerce.service.PaymentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final PaymentService paymentService;

    @Override
    @Transactional
    public OrderDTO placeOrder(String email, PlaceOrderRequest request) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        Cart cart = cartRepository.findByUserIdWithItems(user.getId())
            .orElseThrow(() -> new BadRequestException("Your cart is empty"));

        if (cart.getCartItems() == null || cart.getCartItems().isEmpty()) {
            throw new BadRequestException("Cannot place order with empty cart");
        }

        // Validate stock availability and calculate total
        BigDecimal total = BigDecimal.ZERO;
        for (CartItem cartItem : cart.getCartItems()) {
            Product product = cartItem.getProduct();
            if (cartItem.getQuantity() > product.getStockQuantity()) {
                throw new BadRequestException("Insufficient stock for: " + product.getName());
            }
            total = total.add(cartItem.getSubtotal());
        }

        // Create order
        Order order = Order.builder()
            .user(user)
            .totalAmount(total)
            .shippingAddress(request.getShippingAddress())
            .notes(request.getNotes())
            .status(OrderStatus.PENDING)
            .build();

        Order savedOrder = orderRepository.save(order);

        // Create order items and reduce stock
        List<OrderItem> orderItems = cart.getCartItems().stream().map(cartItem -> {
            Product product = cartItem.getProduct();
            product.setStockQuantity(product.getStockQuantity() - cartItem.getQuantity());

            return OrderItem.builder()
                .order(savedOrder)
                .product(product)
                .quantity(cartItem.getQuantity())
                .price(cartItem.getPrice())
                .build();
        }).collect(Collectors.toList());

        savedOrder.setOrderItems(orderItems);
        orderRepository.save(savedOrder);

        // Clear cart
        cartItemRepository.deleteByCartId(cart.getId());

        // Process payment
        paymentService.processPayment(savedOrder.getId(), request.getPaymentMethod());

        log.info("Order placed: {} for user: {}", savedOrder.getId(), email);
        return toDTO(orderRepository.findById(savedOrder.getId()).orElse(savedOrder));
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<OrderDTO> getOrderHistory(String email, int page, int size) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        Page<Order> orders = orderRepository.findByUserId(user.getId(),
            PageRequest.of(page, size, Sort.by("createdAt").descending()));

        return buildPagedResponse(orders);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderDTO getOrderById(Long id, String email) {
        Order order = orderRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Order", "id", id));

        // Admins can see all; users only their own
        if (!order.getUser().getEmail().equals(email)) {
            User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));
            boolean isAdmin = user.getRoles().stream()
                .anyMatch(r -> r.getName().name().equals("ROLE_ADMIN"));
            if (!isAdmin) throw new BadRequestException("Access denied to this order");
        }

        return toDTO(order);
    }

    @Override
    @Transactional
    public OrderDTO updateOrderStatus(Long id, OrderStatus status) {
        Order order = orderRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Order", "id", id));
        order.setStatus(status);
        return toDTO(orderRepository.save(order));
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<OrderDTO> getAllOrders(int page, int size) {
        Page<Order> orders = orderRepository.findAll(
            PageRequest.of(page, size, Sort.by("createdAt").descending()));
        return buildPagedResponse(orders);
    }

    private PagedResponse<OrderDTO> buildPagedResponse(Page<Order> page) {
        List<OrderDTO> dtos = page.getContent().stream().map(this::toDTO).collect(Collectors.toList());
        return PagedResponse.<OrderDTO>builder()
            .content(dtos)
            .page(page.getNumber())
            .size(page.getSize())
            .totalElements(page.getTotalElements())
            .totalPages(page.getTotalPages())
            .last(page.isLast())
            .build();
    }

    private OrderDTO toDTO(Order o) {
        List<OrderItemDTO> items = o.getOrderItems() == null ? List.of() :
            o.getOrderItems().stream().map(item -> OrderItemDTO.builder()
                .id(item.getId())
                .productId(item.getProduct().getId())
                .productName(item.getProduct().getName())
                .productImageUrl(item.getProduct().getImageUrl())
                .quantity(item.getQuantity())
                .price(item.getPrice())
                .subtotal(item.getSubtotal())
                .build()).collect(Collectors.toList());

        return OrderDTO.builder()
            .id(o.getId())
            .userId(o.getUser() != null ? o.getUser().getId() : null)
            .userEmail(o.getUser() != null ? o.getUser().getEmail() : null)
            .status(o.getStatus())
            .totalAmount(o.getTotalAmount())
            .shippingAddress(o.getShippingAddress())
            .notes(o.getNotes())
            .orderItems(items)
            .createdAt(o.getCreatedAt())
            .updatedAt(o.getUpdatedAt())
            .build();
    }
}
