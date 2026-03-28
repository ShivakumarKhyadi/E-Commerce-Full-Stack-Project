package com.ecommerce.controller;

import com.ecommerce.dto.ApiResponse;
import com.ecommerce.dto.PaymentDTO;
import com.ecommerce.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @GetMapping("/order/{orderId}")
    public ResponseEntity<ApiResponse<PaymentDTO>> getPaymentByOrderId(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getPaymentByOrderId(orderId)));
    }

    @PostMapping("/retry/{orderId}")
    public ResponseEntity<ApiResponse<PaymentDTO>> retryPayment(@PathVariable Long orderId,
                                                                  @RequestParam String paymentMethod) {
        PaymentDTO payment = paymentService.processPayment(orderId, paymentMethod);
        return ResponseEntity.ok(ApiResponse.success("Payment processed", payment));
    }
}
