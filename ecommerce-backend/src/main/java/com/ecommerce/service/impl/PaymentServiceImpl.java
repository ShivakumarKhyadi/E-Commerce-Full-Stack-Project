package com.ecommerce.service.impl;

import com.ecommerce.dto.PaymentDTO;
import com.ecommerce.entity.Order;
import com.ecommerce.entity.Payment;
import com.ecommerce.entity.enums.PaymentStatus;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.OrderRepository;
import com.ecommerce.repository.PaymentRepository;
import com.ecommerce.service.PaymentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Random;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final Random random = new Random();

    @Override
    @Transactional
    public PaymentDTO processPayment(Long orderId, String paymentMethod) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", "id", orderId));

        // Simulate payment: 90% success rate
        boolean success = random.nextDouble() < 0.90;

        Payment payment = Payment.builder()
            .order(order)
            .amount(order.getTotalAmount())
            .paymentMethod(paymentMethod)
            .transactionId("TXN-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase())
            .status(success ? PaymentStatus.SUCCESS : PaymentStatus.FAILED)
            .failureReason(success ? null : "Payment declined by bank. Please try again.")
            .processedAt(LocalDateTime.now())
            .build();

        Payment saved = paymentRepository.save(payment);
        log.info("Payment {} for order {}: {}", saved.getTransactionId(), orderId, saved.getStatus());
        return toDTO(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentDTO getPaymentByOrderId(Long orderId) {
        Payment payment = paymentRepository.findByOrderId(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Payment", "orderId", orderId));
        return toDTO(payment);
    }

    private PaymentDTO toDTO(Payment p) {
        return PaymentDTO.builder()
            .id(p.getId())
            .orderId(p.getOrder() != null ? p.getOrder().getId() : null)
            .amount(p.getAmount())
            .paymentMethod(p.getPaymentMethod())
            .transactionId(p.getTransactionId())
            .status(p.getStatus())
            .failureReason(p.getFailureReason())
            .createdAt(p.getCreatedAt())
            .processedAt(p.getProcessedAt())
            .build();
    }
}
