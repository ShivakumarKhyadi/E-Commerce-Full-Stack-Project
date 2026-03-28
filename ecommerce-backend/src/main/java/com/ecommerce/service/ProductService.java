package com.ecommerce.service;

import com.ecommerce.dto.PagedResponse;
import com.ecommerce.dto.ProductDTO;
import com.ecommerce.dto.ProductRequest;

public interface ProductService {
    PagedResponse<ProductDTO> getAllProducts(int page, int size, String sortBy, String sortDir);
    PagedResponse<ProductDTO> searchProducts(String keyword, Long categoryId, int page, int size);
    ProductDTO getProductById(Long id);
    ProductDTO createProduct(ProductRequest request);
    ProductDTO updateProduct(Long id, ProductRequest request);
    void deleteProduct(Long id);
}
