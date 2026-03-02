-- ============================================================
--  SpazaConnect Database Schema
--  Huawei Cloud RDS for MySQL (Free Tier)
--  Run this file once to initialise your database
-- ============================================================

CREATE DATABASE IF NOT EXISTS spazaconnect CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE spazaconnect;

-- ── USERS ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100)  NOT NULL,
  email        VARCHAR(150)  NOT NULL UNIQUE,
  password     VARCHAR(255)  NOT NULL,
  role         ENUM('owner','customer','courier') NOT NULL DEFAULT 'customer',
  phone        VARCHAR(20),
  area         VARCHAR(100),
  created_at   DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── SHOPS ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS shops (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  owner_id     INT           NOT NULL,
  name         VARCHAR(150)  NOT NULL,
  description  TEXT,
  area         VARCHAR(100)  NOT NULL,
  address      VARCHAR(255),
  phone        VARCHAR(20),
  logo_url     VARCHAR(500),
  is_active    TINYINT(1)    DEFAULT 1,
  created_at   DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── PRODUCTS ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  shop_id      INT           NOT NULL,
  name         VARCHAR(150)  NOT NULL,
  description  TEXT,
  price        DECIMAL(10,2) NOT NULL,
  stock_qty    INT           DEFAULT 0,
  image_url    VARCHAR(500),
  category     VARCHAR(80),
  is_available TINYINT(1)    DEFAULT 1,
  created_at   DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
);

-- ── ORDERS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  customer_id    INT           NOT NULL,
  shop_id        INT           NOT NULL,
  status         ENUM('pending','confirmed','preparing','ready','out_for_delivery','delivered','cancelled')
                               DEFAULT 'pending',
  total          DECIMAL(10,2) NOT NULL,
  delivery_address VARCHAR(255),
  payment_method ENUM('cash','eft','mobile_money') DEFAULT 'cash',
  notes          TEXT,
  created_at     DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES users(id),
  FOREIGN KEY (shop_id)     REFERENCES shops(id)
);

-- ── ORDER ITEMS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  order_id    INT           NOT NULL,
  product_id  INT           NOT NULL,
  quantity    INT           NOT NULL DEFAULT 1,
  unit_price  DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id)   REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- ── DELIVERIES ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS deliveries (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  order_id      INT           NOT NULL UNIQUE,
  courier_id    INT,
  status        ENUM('unassigned','assigned','picked_up','delivered') DEFAULT 'unassigned',
  pickup_time   DATETIME,
  delivered_at  DATETIME,
  notes         TEXT,
  created_at    DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id)    REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (courier_id)  REFERENCES users(id)
);

-- ── NOTICES ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notices (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  shop_id     INT           NOT NULL,
  area        VARCHAR(100)  NOT NULL,
  title       VARCHAR(200)  NOT NULL,
  content     TEXT          NOT NULL,
  created_at  DATETIME      DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
);

-- ── SEED: Demo users (password = "password123" for all) ──────
INSERT INTO users (name, email, password, role, phone, area) VALUES
('Nomsa Dlamini',  'owner@demo.com',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'owner',    '0821234567', 'Soweto'),
('Thabo Mokoena',  'customer@demo.com','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', '0837654321', 'Soweto'),
('Sipho Ndlovu',   'courier@demo.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'courier',  '0849876543', 'Soweto');
