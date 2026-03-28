# 🚀 Deployment Guide — ShopStar E-Commerce (No Docker)

A step-by-step guide to run the Spring Boot backend and static frontend locally or on a VPS.

---

## Prerequisites

| Tool        | Version   | Download |
|-------------|-----------|---------|
| Java JDK    | 17+       | https://adoptium.net/temurin/releases/ |
| Maven       | 3.9+      | https://maven.apache.org/download.cgi |
| MySQL       | 8.0+      | https://dev.mysql.com/downloads/mysql/ |

---

## Step 1 — MySQL Setup

Open MySQL CLI or MySQL Workbench and run:

```sql
-- Create database
CREATE DATABASE IF NOT EXISTS ecommerce_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create a dedicated user (recommended)
CREATE USER IF NOT EXISTS 'ecomuser'@'localhost' IDENTIFIED BY 'StrongPass@123';
GRANT ALL PRIVILEGES ON ecommerce_db.* TO 'ecomuser'@'localhost';
FLUSH PRIVILEGES;
```

Then import the schema and sample data:

```bash
mysql -u root -p ecommerce_db < ecommerce-backend/schema.sql
```

---

## Step 2 — Configure application.properties

Edit `ecommerce-backend/src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/ecommerce_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=root         # or ecomuser
spring.datasource.password=root         # your MySQL password

jwt.secret=ZWNvbW1lcmNlU2VjcmV0S2V5Rm9yUHJvZHVjdGlvblVzZUNoYW5nZU1lSW5Qcm9k
jwt.expiration=86400000                 # 24 hours
```

> **Security Note:** For production, set `jwt.secret` via environment variable:
> ```bash
> export JWT_SECRET=your-strong-base64-key
> ```
> Then in properties: `jwt.secret=${JWT_SECRET}`

---

## Step 3 — Build the JAR

```bash
cd ecommerce-backend
mvn clean package -DskipTests
```

The JAR will be at: `target/ecommerce-backend-1.0.0.jar`

---

## Step 4 — Run the Backend

```bash
java -jar target/ecommerce-backend-1.0.0.jar
```

The API will start at: **http://localhost:8080**

### Run with environment variables (recommended for production):
```bash
java -jar target/ecommerce-backend-1.0.0.jar \
  --spring.datasource.password=YOUR_DB_PASS \
  --jwt.secret=YOUR_JWT_SECRET
```

### Run in background (Linux/Mac):
```bash
nohup java -jar target/ecommerce-backend-1.0.0.jar > logs/app.log 2>&1 &
echo $! > app.pid
```

### Run as Windows service:
Use NSSM (Non-Sucking Service Manager): https://nssm.cc/

---

## Step 5 — Serve the Frontend

### Option A: Open directly in browser (simplest)
Just open `ecommerce-frontend/index.html` in Chrome/Firefox.

> **Note:** You may need to allow CORS in your browser or disable `same-origin` for fetch to work with file:// protocol. Prefer Option B for reliable operation.

### Option B: Use Python's built-in server
```bash
cd ecommerce-frontend
python -m http.server 3000
```
Open: **http://localhost:3000**

### Option C: Use Node.js serve
```bash
npx serve ecommerce-frontend -p 3000
```

### Option D: Nginx (Production)

Install Nginx, then add to `/etc/nginx/sites-available/shopstar`:

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Serve frontend
    root /var/www/shopstar/ecommerce-frontend;
    index index.html;
    try_files $uri $uri/ /index.html;

    # Proxy API calls to Spring Boot
    location /api/ {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Enable and restart:
```bash
sudo ln -s /etc/nginx/sites-available/shopstar /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl restart nginx
```

---

## Step 6 — Run Tests

```bash
cd ecommerce-backend
mvn test
```

---

## API Endpoints Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Register new user |
| POST | `/api/auth/login` | Public | Login, returns JWT |
| GET | `/api/products` | Public | Get all products (paged) |
| GET | `/api/products/search` | Public | Search/filter products |
| GET | `/api/products/{id}` | Public | Get product by ID |
| POST | `/api/products` | ADMIN | Create product |
| PUT | `/api/products/{id}` | ADMIN | Update product |
| DELETE | `/api/products/{id}` | ADMIN | Soft delete product |
| GET | `/api/categories` | Public | Get all categories |
| GET | `/api/cart` | USER | View cart |
| POST | `/api/cart/add` | USER | Add item to cart |
| PUT | `/api/cart/items/{id}` | USER | Update cart item qty |
| DELETE | `/api/cart/items/{id}` | USER | Remove cart item |
| POST | `/api/orders` | USER | Place order |
| GET | `/api/orders/my-orders` | USER | Order history |
| PUT | `/api/orders/{id}/status` | ADMIN | Update order status |
| GET | `/api/payments/order/{id}` | USER | Get payment info |

---

## Default Credentials (from schema.sql)

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@ecommerce.com` | `admin123` |
| User | `john@example.com` | `user123` |

---

## Environment Variables Summary

| Variable | Description | Default |
|----------|-------------|---------|
| `SPRING_DATASOURCE_URL` | MySQL connection URL | `jdbc:mysql://localhost:3306/ecommerce_db` |
| `SPRING_DATASOURCE_USERNAME` | DB username | `root` |
| `SPRING_DATASOURCE_PASSWORD` | DB password | `root` |
| `JWT_SECRET` | Base64 JWT signing secret | (see properties) |
| `SERVER_PORT` | API server port | `8080` |

---

## Hosting Options (No Docker)

| Platform | Notes |
|----------|-------|
| **AWS EC2** | Launch t2.micro, install Java + MySQL, copy JAR |
| **DigitalOcean Droplet** | Ubuntu 22.04, 2GB RAM recommended |
| **Google Cloud Compute** | Similar to AWS EC2 |
| **Railway.app** | Free tier, GitHub deployment—set env vars in dashboard |
| **Render.com** | Free tier for backend, connect MySQL (PlanetScale) |
| **Azure VM** | Java + MySQL on Windows Server |

---

## Performance Tips

1. **Enable MySQL query cache** in `my.cnf`:
   ```ini
   query_cache_size = 64M
   innodb_buffer_pool_size = 512M
   ```
2. **JVM Tuning** for production:
   ```bash
   java -Xms512m -Xmx1024m -jar ecommerce-backend-1.0.0.jar
   ```
3. **Spring Boot profiles** — create `application-prod.properties` with production settings
4. **CDN** — serve frontend static files via Cloudflare CDN for global performance
