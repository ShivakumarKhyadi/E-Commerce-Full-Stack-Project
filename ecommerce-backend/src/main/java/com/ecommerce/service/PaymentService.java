package com.ecommerce.service;

import com.ecommerce.dto.PaymentDTO;

public interface PaymentService {
    PaymentDTO processPayment(Long orderId, String paymentMethod);
    PaymentDTO getPaymentByOrderId(Long orderId);
}
