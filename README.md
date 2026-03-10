# 🚖 CabBooking — Full-Stack Ride-Hailing Application

A complete, industry-level cab booking platform built with **Java Spring Boot** backend and **React.js** frontend.

---

## 🏗️ Architecture Overview

```
Frontend (React + Tailwind CSS)
         ↓ HTTP REST + WebSocket
Spring Boot REST APIs (Port 8080)
         ↓
Service Layer (Business Logic)
         ↓
JPA / Hibernate ORM
         ↓
PostgreSQL Database
```

---

## 🔧 Tech Stack

| Layer          | Technology                              |
|----------------|-----------------------------------------|
| Backend        | Java 17, Spring Boot 3.2               |
| Security       | Spring Security, JWT, OAuth2 (Google)  |
| Database       | PostgreSQL 15, Hibernate/JPA           |
| Real-Time      | Spring WebSocket, STOMP                |
| Payments       | Stripe Java SDK                        |
| Cache          | Redis                                   |
| Email          | JavaMailSender (SMTP)                  |
| PDF            | iText 8                                |
| Frontend       | React 18, Tailwind CSS, Vite           |
| Charts         | Recharts                               |
| Build Tools    | Maven (Backend), npm (Frontend)        |

---

## 🚀 Quick Start

### Prerequisites
- Java 17+
- Node.js 18+
- PostgreSQL 15+
- Redis (optional)
- Maven 3.8+

---

### 1. Database Setup

```bash
psql -U postgres
\i database/schema.sql
```

Default admin credentials:
- **Email:** admin@cabbooking.com
- **Password:** Admin@123

---

### 2. Backend Setup

```bash
cd backend

# Configure your settings
nano src/main/resources/application.properties
# Update: DB credentials, JWT secret, Stripe keys, Google OAuth, Mail config

# Build and run
mvn clean install
mvn spring-boot:run
```

Backend runs on: `http://localhost:8080/api`

---

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: `http://localhost:3000`

---

## ⚙️ Configuration (application.properties)

```properties
# Database
spring.datasource.url=jdbc:postgresql://localhost:5432/cab_booking_db
spring.datasource.username=postgres
spring.datasource.password=YOUR_PASSWORD

# JWT
app.jwt.secret=YOUR_256_BIT_SECRET_KEY
app.jwt.expiration=86400000

# Stripe
stripe.api.key=sk_test_YOUR_STRIPE_KEY
stripe.webhook.secret=whsec_YOUR_WEBHOOK_SECRET

# Google OAuth2
spring.security.oauth2.client.registration.google.client-id=YOUR_CLIENT_ID
spring.security.oauth2.client.registration.google.client-secret=YOUR_SECRET

# Mail
spring.mail.username=your@gmail.com
spring.mail.password=your-app-password
```

---

## 📡 API Reference

### 🔐 Authentication
| Method | Endpoint              | Description           | Auth |
|--------|-----------------------|-----------------------|------|
| POST   | /auth/register        | Register new user     | ❌   |
| POST   | /auth/login           | Login with JWT        | ❌   |
| POST   | /auth/refresh         | Refresh access token  | ❌   |
| GET    | /oauth2/authorization/google | Google OAuth2 | ❌   |

### 🚖 Rides
| Method | Endpoint                | Description             | Role   |
|--------|-------------------------|-------------------------|--------|
| POST   | /rides/book             | Book a new ride         | RIDER  |
| POST   | /rides/{id}/accept      | Accept ride request     | DRIVER |
| POST   | /rides/{id}/start       | Start the ride          | DRIVER |
| POST   | /rides/{id}/complete    | Complete the ride       | DRIVER |
| POST   | /rides/{id}/cancel      | Cancel a ride           | ANY    |
| GET    | /rides/history/rider    | Rider's ride history    | RIDER  |
| GET    | /rides/history/driver   | Driver's ride history   | DRIVER |

### 💳 Payments
| Method | Endpoint                   | Description              | Auth |
|--------|----------------------------|--------------------------|------|
| POST   | /payments/create-intent    | Create Stripe intent     | ✅   |
| POST   | /payments/webhook          | Stripe webhook handler   | ❌   |

### ⭐ Ratings
| Method | Endpoint                   | Description             | Role  |
|--------|----------------------------|-------------------------|-------|
| POST   | /ratings                   | Submit a rating         | RIDER |
| GET    | /ratings/driver/{id}       | Get driver ratings      | ANY   |

### 🛡️ Admin
| Method | Endpoint                         | Description             |
|--------|----------------------------------|-------------------------|
| GET    | /admin/dashboard/stats           | Platform statistics     |
| GET    | /admin/users                     | All users               |
| GET    | /admin/drivers                   | All drivers             |
| GET    | /admin/rides                     | All rides               |
| PATCH  | /admin/users/{id}/toggle-status  | Suspend/activate user   |
| PATCH  | /admin/drivers/{id}/approve      | Approve driver          |
| PATCH  | /admin/drivers/{id}/reject       | Reject driver           |

---

## 🔌 WebSocket Events

**Endpoint:** `ws://localhost:8080/api/ws` (SockJS)

| Destination                    | Direction        | Description             |
|-------------------------------|------------------|-------------------------|
| /app/driver/location          | Client → Server  | Driver location update  |
| /user/queue/ride-request      | Server → Driver  | New ride request        |
| /user/queue/ride-update       | Server → Rider   | Ride status update      |
| /user/queue/driver-location   | Server → Rider   | Live driver location    |
| /topic/sos-alerts             | Server → Admin   | SOS alert broadcast     |

---

## 💡 Key Features

### 🗺️ Fare Calculation
```
Base Fare:     $2.50
Per KM:        $1.20
Per Minute:    $0.25
Minimum Fare:  $5.00
Peak Surcharge: +30% (8–10 AM, 5–8 PM)
```

### 🔍 Driver Search
Uses the **Haversine formula** to find drivers within 5 km radius:
```sql
6371 * acos(cos(radians(lat)) * cos(radians(driver_lat))
    * cos(radians(driver_lng) - radians(lng))
    + sin(radians(lat)) * sin(radians(driver_lat)))
```

### 💳 Payment Flow
1. Ride completes → `POST /payments/create-intent`
2. Stripe PaymentIntent created
3. Frontend confirms with `@stripe/react-stripe-js`
4. Stripe webhook → `/payments/webhook`
5. Payment record updated → Email receipt sent

---

## 🗄️ Database Schema

```
users ──────────── drivers
  │                   │
  │ (rider_id)        │ (driver_id)
  └──── rides ────────┘
           │
           ├── payments (1:1)
           └── ratings (1:1)

promo_codes (standalone)
support_tickets → users
```

---

## 📁 Project Structure

```
cab-booking/
├── backend/
│   ├── pom.xml
│   └── src/main/java/com/cabbooking/
│       ├── CabBookingApplication.java
│       ├── config/          # Security, WebSocket, AppConfig
│       ├── controller/      # REST Controllers
│       ├── dto/             # Request/Response DTOs
│       ├── entity/          # JPA Entities
│       ├── enums/           # UserRole, RideStatus, etc.
│       ├── exception/       # Custom exceptions + handler
│       ├── repository/      # Spring Data JPA Repos
│       ├── security/        # JWT, UserDetailsService
│       ├── service/         # Business Logic
│       └── websocket/       # WebSocket Controllers
├── frontend/
│   └── src/
│       ├── context/         # Auth Context
│       ├── hooks/           # useWebSocket
│       ├── pages/           # All page components
│       ├── services/        # Axios API service
│       ├── App.jsx
│       └── main.jsx
└── database/
    └── schema.sql
```

---

## 👥 User Roles

| Role   | Capabilities                                              |
|--------|----------------------------------------------------------|
| RIDER  | Book rides, view history, rate drivers, apply promos     |
| DRIVER | Accept/decline rides, update location, view earnings     |
| ADMIN  | Manage users, approve drivers, view all transactions     |

---

## 🔒 Security

- **JWT Authentication** with access + refresh token pattern
- **BCrypt** password hashing
- **Role-Based Access Control** via `@PreAuthorize`
- **OAuth2** Google Social Login
- **CORS** configured for React frontend
- **Stateless** sessions (no server-side session storage)

---

## 📧 Email Notifications

Automated emails sent for:
- Welcome email on registration
- Ride confirmation (driver assigned)
- Payment receipt with trip details

---

## 🧪 Testing

```bash
# Backend tests
cd backend
mvn test

# Sample test credentials
Rider:  rider@test.com  / password123
Driver: driver@test.com / password123
Admin:  admin@cabbooking.com / Admin@123
```

---

## 🚀 Deployment

### Docker (recommended)
```bash
# Build backend
cd backend && mvn clean package
docker build -t cab-booking-api .

# Build frontend  
cd frontend && npm run build
docker build -t cab-booking-ui .
```

### Environment Variables
```
DATABASE_URL=postgresql://...
JWT_SECRET=...
STRIPE_API_KEY=...
GOOGLE_CLIENT_ID=...
```
