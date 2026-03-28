# 🛒 E-Commerce Full Stack Application

A full-stack E-Commerce web application built using **Spring Boot, MySQL, and JavaScript**, featuring secure authentication, product management, and a complete shopping flow.

---

## 🚀 Features

* 🔐 User Authentication (JWT-based login & registration)
* 🛡 Role-Based Authorization (USER / ADMIN)
* 🛍 Product Management (Add, Update, Delete)
* 🗂 Category-wise Product Browsing
* 🛒 Cart Management System
* 📦 Order Processing
* 🌐 RESTful APIs
* 🎨 Responsive Frontend UI

---

## 🛠 Tech Stack

### Backend

* Java
* Spring Boot
* Spring Security
* JWT Authentication
* Maven

### Frontend

* HTML
* CSS
* JavaScript

### Database

* MySQL

---

## 📂 Project Structure

```
E Commerce Proj/
│
├── ecommerce-backend/
│   ├── src/main/java
│   ├── src/main/resources
│   └── pom.xml
│
├── ecommerce-frontend/
│   ├── index.html
│   ├── js/
│   └── css/
```

---

## ⚙️ Setup Instructions

### 🔹 Backend Setup

1. Clone the repository:

```
git clone https://github.com/ShivakumarKhyadi/E-Commerce-Full-Stack-Project.git
```

2. Navigate to backend:

```
cd ecommerce-backend
```

3. Configure MySQL in `application.properties`

4. Run the application:

```
mvn spring-boot:run
```

---

### 🔹 Frontend Setup

1. Navigate to frontend:

```
cd ecommerce-frontend
```

2. Run using Live Server OR:

```
python -m http.server 3000
```

3. Open in browser:

```
http://localhost:3000
```

---

## 🔑 API Endpoints

### Authentication

* `POST /api/auth/register`
* `POST /api/auth/login`

### Products

* `GET /api/products`
* `POST /api/products` (ADMIN)
* `PUT /api/products` (ADMIN)
* `DELETE /api/products` (ADMIN)

### Cart & Orders

* `GET /api/cart`
* `POST /api/orders`

---

## 🔐 Security

* JWT-based authentication
* Stateless session management
* Role-based access control

---

## 📸 Screenshots

*Add screenshots here (Home, Login, Products, Cart)*

---

## 💡 Future Enhancements

* 🔍 Advanced search & filtering
* ❤️ Wishlist feature
* 💳 Payment gateway integration
* 📊 Admin dashboard

---

## 👨‍💻 Author

**Shivakumar Khyadi**
Electronics & Communication Engineering Graduate

---

## ⭐ Show Your Support

If you like this project, give it a ⭐ on GitHub!
