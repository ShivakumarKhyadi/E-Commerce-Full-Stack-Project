package com.ecommerce.service;

import com.ecommerce.dto.AddToCartRequest;
import com.ecommerce.dto.CartDTO;

public interface CartService {
    CartDTO getCart(String email);
    CartDTO addToCart(String email, AddToCartRequest request);
    CartDTO updateCartItem(String email, Long cartItemId, int quantity);
    CartDTO removeFromCart(String email, Long cartItemId);
    void clearCart(String email);
}
