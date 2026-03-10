-- ============================================================
-- CAB BOOKING APPLICATION - PostgreSQL Schema
-- ============================================================

CREATE DATABASE cab_booking_db;
\c cab_booking_db;

-- ============================================================
-- USERS TABLE
-- ============================================================
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255),
    phone_number VARCHAR(20) UNIQUE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('RIDER', 'DRIVER', 'ADMIN')),
    profile_picture VARCHAR(500),
    is_active BOOLEAN DEFAULT true NOT NULL,
    is_email_verified BOOLEAN DEFAULT false NOT NULL,
    oauth_provider VARCHAR(50),
    oauth_id VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- ============================================================
-- DRIVERS TABLE
-- ============================================================
CREATE TABLE drivers (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    license_number VARCHAR(50) UNIQUE NOT NULL,
    vehicle_model VARCHAR(100) NOT NULL,
    vehicle_plate_number VARCHAR(20) UNIQUE NOT NULL,
    vehicle_color VARCHAR(50) NOT NULL,
    vehicle_year INT NOT NULL,
    status VARCHAR(20) DEFAULT 'OFFLINE' CHECK (status IN ('AVAILABLE', 'ON_TRIP', 'OFFLINE', 'SUSPENDED')),
    current_latitude DECIMAL(10, 8),
    current_longitude DECIMAL(11, 8),
    is_verified BOOLEAN DEFAULT false NOT NULL,
    is_approved BOOLEAN DEFAULT false NOT NULL,
    average_rating DECIMAL(3, 2) DEFAULT 0.0 NOT NULL,
    total_rides INT DEFAULT 0 NOT NULL,
    total_earnings DECIMAL(12, 2) DEFAULT 0.00 NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_drivers_status ON drivers(status);
CREATE INDEX idx_drivers_location ON drivers(current_latitude, current_longitude);

-- ============================================================
-- RIDES TABLE
-- ============================================================
CREATE TABLE rides (
    id BIGSERIAL PRIMARY KEY,
    rider_id BIGINT NOT NULL REFERENCES users(id),
    driver_id BIGINT REFERENCES drivers(id),
    pickup_address VARCHAR(500) NOT NULL,
    pickup_latitude DECIMAL(10, 8) NOT NULL,
    pickup_longitude DECIMAL(11, 8) NOT NULL,
    dropoff_address VARCHAR(500) NOT NULL,
    dropoff_latitude DECIMAL(10, 8) NOT NULL,
    dropoff_longitude DECIMAL(11, 8) NOT NULL,
    status VARCHAR(30) DEFAULT 'REQUESTED' CHECK (status IN (
        'REQUESTED', 'DRIVER_ASSIGNED', 'DRIVER_EN_ROUTE', 'DRIVER_ARRIVED',
        'RIDE_STARTED', 'RIDE_COMPLETED', 'CANCELLED', 'PAYMENT_PENDING', 'PAYMENT_COMPLETED'
    )),
    estimated_fare DECIMAL(10, 2) NOT NULL,
    final_fare DECIMAL(10, 2),
    distance_km DOUBLE PRECISION,
    estimated_duration_minutes INT,
    requested_at TIMESTAMP,
    accepted_at TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    cancellation_reason VARCHAR(500),
    promo_code VARCHAR(50),
    discount_amount DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_rides_rider ON rides(rider_id);
CREATE INDEX idx_rides_driver ON rides(driver_id);
CREATE INDEX idx_rides_status ON rides(status);
CREATE INDEX idx_rides_created ON rides(created_at DESC);

-- ============================================================
-- PAYMENTS TABLE
-- ============================================================
CREATE TABLE payments (
    id BIGSERIAL PRIMARY KEY,
    ride_id BIGINT UNIQUE NOT NULL REFERENCES rides(id),
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'USD' NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED')),
    stripe_payment_intent_id VARCHAR(200) UNIQUE,
    stripe_charge_id VARCHAR(200),
    payment_method VARCHAR(50),
    paid_at TIMESTAMP,
    receipt_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payments_stripe ON payments(stripe_payment_intent_id);

-- ============================================================
-- RATINGS TABLE
-- ============================================================
CREATE TABLE ratings (
    id BIGSERIAL PRIMARY KEY,
    ride_id BIGINT UNIQUE NOT NULL REFERENCES rides(id),
    driver_id BIGINT NOT NULL REFERENCES drivers(id),
    rider_id BIGINT NOT NULL REFERENCES users(id),
    rating_value INT NOT NULL CHECK (rating_value BETWEEN 1 AND 5),
    comment VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_ratings_driver ON ratings(driver_id);

-- ============================================================
-- PROMO CODES TABLE
-- ============================================================
CREATE TABLE promo_codes (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    discount_percentage DECIMAL(5, 2) NOT NULL,
    max_discount_amount DECIMAL(10, 2) NOT NULL,
    usage_limit INT NOT NULL,
    used_count INT DEFAULT 0 NOT NULL,
    expiry_date TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- ============================================================
-- SUPPORT TICKETS TABLE
-- ============================================================
CREATE TABLE support_tickets (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    ride_id BIGINT REFERENCES rides(id),
    subject VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
    admin_response TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- SEED DATA - Admin User
-- ============================================================
-- Password: Admin@123 (BCrypt hashed)
INSERT INTO users (full_name, email, password, role, is_active, is_email_verified)
VALUES ('Admin User', 'admin@cabbooking.com',
        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LmTT.18GnW2',
        'ADMIN', true, true);

-- Sample Promo Code
INSERT INTO promo_codes (code, discount_percentage, max_discount_amount, usage_limit, expiry_date)
VALUES ('WELCOME20', 20.00, 10.00, 100, '2026-12-31 23:59:59');

-- ============================================================
-- USEFUL VIEWS
-- ============================================================

-- Active rides with driver and rider info
CREATE VIEW v_active_rides AS
SELECT r.id, r.status, r.pickup_address, r.dropoff_address,
       r.estimated_fare, r.distance_km,
       u.full_name AS rider_name, u.phone_number AS rider_phone,
       du.full_name AS driver_name, d.vehicle_model, d.vehicle_plate_number
FROM rides r
JOIN users u ON r.rider_id = u.id
LEFT JOIN drivers d ON r.driver_id = d.id
LEFT JOIN users du ON d.user_id = du.id
WHERE r.status NOT IN ('RIDE_COMPLETED', 'CANCELLED', 'PAYMENT_COMPLETED');

-- Driver earnings summary
CREATE VIEW v_driver_earnings AS
SELECT d.id, u.full_name, d.total_rides, d.total_earnings, d.average_rating, d.status
FROM drivers d
JOIN users u ON d.user_id = u.id
ORDER BY d.total_earnings DESC;
