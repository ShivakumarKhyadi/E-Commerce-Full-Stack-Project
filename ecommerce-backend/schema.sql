-- ==========================================
-- E-Commerce Database Schema
-- MySQL 8.0+
-- ==========================================

CREATE DATABASE IF NOT EXISTS ecommerce_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ecommerce_db;

-- ==========================================
-- ROLES
-- ==========================================
CREATE TABLE IF NOT EXISTS roles (
    id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    name    VARCHAR(50) NOT NULL UNIQUE,
    INDEX idx_role_name (name)
) ENGINE=InnoDB;

-- ==========================================
-- USERS
-- ==========================================
CREATE TABLE IF NOT EXISTS users (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    first_name  VARCHAR(100) NOT NULL,
    last_name   VARCHAR(100) NOT NULL,
    email       VARCHAR(150) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    phone       VARCHAR(20),
    address     VARCHAR(500),
    enabled     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_email (email)
) ENGINE=InnoDB;

-- ==========================================
-- USER_ROLES (Join Table)
-- ==========================================
CREATE TABLE IF NOT EXISTS user_roles (
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB;

-- ==========================================
-- CATEGORIES
-- ==========================================
CREATE TABLE IF NOT EXISTS categories (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500),
    image_url   VARCHAR(255),
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    INDEX idx_category_name (name)
) ENGINE=InnoDB;

-- ==========================================
-- PRODUCTS
-- ==========================================
CREATE TABLE IF NOT EXISTS products (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(200) NOT NULL,
    description     TEXT,
    price           DECIMAL(10,2) NOT NULL,
    stock_quantity  INT NOT NULL DEFAULT 0,
    image_url       VARCHAR(255),
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    category_id     BIGINT NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_product_category FOREIGN KEY (category_id) REFERENCES categories(id),
    INDEX idx_product_category (category_id),
    INDEX idx_product_name (name),
    INDEX idx_product_price (price),
    INDEX idx_product_active (active)
) ENGINE=InnoDB;

-- ==========================================
-- CARTS
-- ==========================================
CREATE TABLE IF NOT EXISTS carts (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT NOT NULL UNIQUE,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_cart_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ==========================================
-- CART_ITEMS
-- ==========================================
CREATE TABLE IF NOT EXISTS cart_items (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    cart_id     BIGINT NOT NULL,
    product_id  BIGINT NOT NULL,
    quantity    INT NOT NULL,
    price       DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_cart_item_cart    FOREIGN KEY (cart_id)    REFERENCES carts(id) ON DELETE CASCADE,
    CONSTRAINT fk_cart_item_product FOREIGN KEY (product_id) REFERENCES products(id),
    INDEX idx_cart_item_cart (cart_id),
    UNIQUE KEY uq_cart_product (cart_id, product_id)
) ENGINE=InnoDB;

-- ==========================================
-- ORDERS
-- ==========================================
CREATE TABLE IF NOT EXISTS orders (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id          BIGINT NOT NULL,
    status           VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    total_amount     DECIMAL(12,2) NOT NULL,
    shipping_address VARCHAR(500),
    notes            VARCHAR(500),
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_order_user   (user_id),
    INDEX idx_order_status (status)
) ENGINE=InnoDB;

-- ==========================================
-- ORDER_ITEMS
-- ==========================================
CREATE TABLE IF NOT EXISTS order_items (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id    BIGINT NOT NULL,
    product_id  BIGINT NOT NULL,
    quantity    INT NOT NULL,
    price       DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_order_item_order   FOREIGN KEY (order_id)   REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_order_item_product FOREIGN KEY (product_id) REFERENCES products(id),
    INDEX idx_order_item_order (order_id)
) ENGINE=InnoDB;

-- ==========================================
-- PAYMENTS
-- ==========================================
CREATE TABLE IF NOT EXISTS payments (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id        BIGINT NOT NULL UNIQUE,
    amount          DECIMAL(12,2) NOT NULL,
    payment_method  VARCHAR(50),
    transaction_id  VARCHAR(100),
    status          VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    failure_reason  VARCHAR(500),
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    processed_at    DATETIME,
    CONSTRAINT fk_payment_order FOREIGN KEY (order_id) REFERENCES orders(id),
    INDEX idx_payment_order (order_id)
) ENGINE=InnoDB;


-- ==========================================
-- SAMPLE DATA
-- ==========================================

-- Roles
INSERT IGNORE INTO roles (name) VALUES ('ROLE_USER'), ('ROLE_ADMIN');

-- Admin user (password: admin123)
INSERT IGNORE INTO users (first_name, last_name, email, password, phone, address, enabled)
VALUES ('Admin', 'User', 'admin@ecommerce.com',
        '$2a$12$92IAm.rDWYrT8vUBHiKquO9HYwsezA/BFjdkV9aHvqXI2JvK77DRi',
        '9999999999', '123 Admin Street, City, India', TRUE);

-- Regular user (password: user123)
INSERT IGNORE INTO users (first_name, last_name, email, password, phone, address, enabled)
VALUES ('John', 'Doe', 'john@example.com',
        '$2a$12$3Hys8OXbGpPsHXj1l.lB7.4qqtEFAiPe5t7jAJHkzlqt0LsHW5.22',
        '8888888888', '456 User Lane, Mumbai, India', TRUE);

-- Assign roles
INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r WHERE u.email = 'admin@ecommerce.com' AND r.name = 'ROLE_ADMIN';
INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r WHERE u.email = 'admin@ecommerce.com' AND r.name = 'ROLE_USER';
INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r WHERE u.email = 'john@example.com' AND r.name = 'ROLE_USER';

-- Categories
INSERT IGNORE INTO categories (name, description, image_url, active) VALUES
('Electronics',    'Smartphones, Laptops, Gadgets and more',        'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400', TRUE),
('Clothing',       'Men, Women and Kids Fashion',                   'https://images.unsplash.com/photo-1445205170230-053b83016050?w=400', TRUE),
('Books',          'Bestsellers, Textbooks, Fiction & Non-fiction', 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400', TRUE),
('Home & Kitchen', 'Appliances, Cookware, Decor and more',          'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400', TRUE),
('Sports',         'Sports equipment, Fitness gear, Outdoors',      'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400', TRUE);

-- Products
INSERT IGNORE INTO products (name, description, price, stock_quantity, image_url, active, category_id, created_at, updated_at)
SELECT 'Apple iPhone 15 Pro', 'Latest Apple flagship with A17 Pro chip, 48MP camera, titanium design', 134999.00, 50,
       'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400', TRUE, c.id, NOW(), NOW()
FROM categories c WHERE c.name = 'Electronics';

INSERT IGNORE INTO products (name, description, price, stock_quantity, image_url, active, category_id, created_at, updated_at)
SELECT 'Samsung Galaxy S24', 'Galaxy AI, 200MP camera, 5000mAh battery, 6.8 inch display', 89999.00, 75,
       'https://images.unsplash.com/photo-1610945264803-c22b62d2a7b3?w=400', TRUE, c.id, NOW(), NOW()
FROM categories c WHERE c.name = 'Electronics';

INSERT IGNORE INTO products (name, description, price, stock_quantity, image_url, active, category_id, created_at, updated_at)
SELECT 'Sony WH-1000XM5 Headphones', 'Industry-leading noise canceling headphones with 30hr battery', 29999.00, 100,
       'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400', TRUE, c.id, NOW(), NOW()
FROM categories c WHERE c.name = 'Electronics';

INSERT IGNORE INTO products (name, description, price, stock_quantity, image_url, active, category_id, created_at, updated_at)
SELECT 'MacBook Air M2', '13.6-inch display, Apple M2 chip, 8GB RAM, 256GB SSD', 114900.00, 30,
       'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=400', TRUE, c.id, NOW(), NOW()
FROM categories c WHERE c.name = 'Electronics';

INSERT IGNORE INTO products (name, description, price, stock_quantity, image_url, active, category_id, created_at, updated_at)
SELECT 'Men''s Classic Denim Jacket', 'Premium stonewashed denim jacket, relaxed fit, multiple pockets', 2499.00, 200,
       'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=400', TRUE, c.id, NOW(), NOW()
FROM categories c WHERE c.name = 'Clothing';

INSERT IGNORE INTO products (name, description, price, stock_quantity, image_url, active, category_id, created_at, updated_at)
SELECT 'Women''s Floral Summer Dress', 'Lightweight floral printed maxi dress, perfect for summer', 1899.00, 150,
       'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=400', TRUE, c.id, NOW(), NOW()
FROM categories c WHERE c.name = 'Clothing';

INSERT IGNORE INTO products (name, description, price, stock_quantity, image_url, active, category_id, created_at, updated_at)
SELECT 'Atomic Habits', 'An Easy & Proven Way to Build Good Habits & Break Bad Ones by James Clear', 599.00, 500,
       'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400', TRUE, c.id, NOW(), NOW()
FROM categories c WHERE c.name = 'Books';

INSERT IGNORE INTO products (name, description, price, stock_quantity, image_url, active, category_id, created_at, updated_at)
SELECT 'The Psychology of Money', 'Timeless lessons on wealth, greed, and happiness by Morgan Housel', 449.00, 300,
       'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=400', TRUE, c.id, NOW(), NOW()
FROM categories c WHERE c.name = 'Books';

INSERT IGNORE INTO products (name, description, price, stock_quantity, image_url, active, category_id, created_at, updated_at)
SELECT 'Instant Pot Duo 7-in-1', 'Electric Pressure Cooker, Slow Cooker, Rice Cooker, Steamer, 6 Qt', 8999.00, 80,
       'https://images.unsplash.com/photo-1585515320310-259814833e62?w=400', TRUE, c.id, NOW(), NOW()
FROM categories c WHERE c.name = 'Home & Kitchen';

INSERT IGNORE INTO products (name, description, price, stock_quantity, image_url, active, category_id, created_at, updated_at)
SELECT 'Yoga Mat Premium', 'Extra thick non-slip yoga mat with carry strap, 6mm thickness', 1299.00, 200,
       'https://images.unsplash.com/photo-1592432678016-e910b452f9a2?w=400', TRUE, c.id, NOW(), NOW()
FROM categories c WHERE c.name = 'Sports';
