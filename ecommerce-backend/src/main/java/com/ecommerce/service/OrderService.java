package com.ecommerce.service;

import com.ecommerce.dto.OrderDTO;
import com.ecommerce.dto.PagedResponse;
import com.ecommerce.dto.PlaceOrderRequest;
import com.ecommerce.entity.enums.OrderStatus;

public interface OrderService {
    OrderDTO placeOrder(String email, PlaceOrderRequest request);
    PagedResponse<OrderDTO> getOrderHistory(String email, int page, int size);
    OrderDTO getOrderById(Long id, String email);
    OrderDTO updateOrderStatus(Long id, OrderStatus status);
    PagedResponse<OrderDTO> getAllOrders(int page, int size);
}
