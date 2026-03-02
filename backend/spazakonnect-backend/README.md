# SpazaConnect Backend API
### Powered by Huawei Cloud (RDS MySQL · ECS · OBS · SMS · ModelArts)

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp .env.example .env
# → Fill in your Huawei Cloud RDS credentials in .env

# 3. Initialise database (run once)
mysql -h YOUR_RDS_HOST -u YOUR_USER -p < schema.sql

# 4. Start development server
npm run dev

# 5. Test health check
curl http://localhost:5000/api/health
```

---

## Demo Credentials (seeded in schema.sql)
| Role     | Email               | Password    |
|----------|---------------------|-------------|
| Owner    | owner@demo.com      | password    |
| Customer | customer@demo.com   | password    |
| Courier  | courier@demo.com    | password    |

---

## API Reference

All protected routes require:
```
Authorization: Bearer <token>
```

---

### AUTH
| Method | Endpoint             | Auth | Description         |
|--------|----------------------|------|---------------------|
| POST   | /api/auth/register   | No   | Register new user   |
| POST   | /api/auth/login      | No   | Login               |
| GET    | /api/auth/me         | Yes  | Get current user    |

**Register body:**
```json
{ "name": "Nomsa", "email": "nomsa@test.com", "password": "pass123",
  "role": "owner", "phone": "0821234567", "area": "Soweto" }
```

---

### SHOPS
| Method | Endpoint         | Auth    | Role   | Description          |
|--------|------------------|---------|--------|----------------------|
| GET    | /api/shops       | No      | -      | List all shops       |
| GET    | /api/shops/my    | Yes     | owner  | Get my shop          |
| GET    | /api/shops/:id   | No      | -      | Get shop + products  |
| POST   | /api/shops       | Yes     | owner  | Create shop          |
| PUT    | /api/shops/:id   | Yes     | owner  | Update shop          |

POST/PUT accepts `multipart/form-data` with optional `logo` image file.

---

### PRODUCTS
| Method | Endpoint            | Auth | Role  | Description       |
|--------|---------------------|------|-------|-------------------|
| GET    | /api/products       | No   | -     | List (by shop_id) |
| POST   | /api/products       | Yes  | owner | Add product       |
| PUT    | /api/products/:id   | Yes  | owner | Update product    |
| DELETE | /api/products/:id   | Yes  | owner | Delete product    |

**Add product body (multipart):**
```
name, price, description, stock_qty, category, image (file)
```

---

### ORDERS
| Method | Endpoint                  | Auth | Role     | Description           |
|--------|---------------------------|------|----------|-----------------------|
| POST   | /api/orders               | Yes  | customer | Place order           |
| GET    | /api/orders/my            | Yes  | customer | My orders             |
| GET    | /api/orders/shop          | Yes  | owner    | Incoming shop orders  |
| PUT    | /api/orders/:id/status    | Yes  | owner    | Update order status   |

**Place order body:**
```json
{
  "shop_id": 1,
  "items": [{ "product_id": 1, "quantity": 2 }],
  "delivery_address": "12 Vilakazi St, Soweto",
  "payment_method": "cash"
}
```

**Order statuses:** `pending → confirmed → preparing → ready → out_for_delivery → delivered`

---

### DELIVERIES
| Method | Endpoint                      | Auth | Role    | Description              |
|--------|-------------------------------|------|---------|--------------------------|
| GET    | /api/deliveries/available     | Yes  | courier | Unclaimed deliveries     |
| GET    | /api/deliveries/my            | Yes  | courier | My deliveries            |
| PUT    | /api/deliveries/:id/assign    | Yes  | courier | Claim a delivery         |
| PUT    | /api/deliveries/:id/status    | Yes  | courier | Update delivery status   |

---

### NOTICES
| Method | Endpoint               | Auth | Role  | Description              |
|--------|------------------------|------|-------|--------------------------|
| GET    | /api/notices           | No   | -     | List notices (by area)   |
| POST   | /api/notices           | Yes  | owner | Post notice              |
| DELETE | /api/notices/:id       | Yes  | owner | Delete notice            |
| GET    | /api/notices/insights  | Yes  | owner | AI insights (ModelArts)  |

---

## Huawei Cloud Setup Guide

### 1. RDS for MySQL (Free Tier)
1. Login at huaweicloud.com → Console → RDS
2. Create instance → MySQL 8.0 → Free tier
3. Set DB name: `spazaconnect`
4. Copy endpoint URL into `.env` as `DB_HOST`

### 2. ECS (for deployment)
1. Console → ECS → Create instance → Free tier (1vCPU / 1GB)
2. Install Node.js: `curl -fsSL https://deb.nodesource.com/setup_18.x | bash - && apt install nodejs`
3. Clone your repo, copy `.env`, run `npm start`

### 3. OBS (Object Storage — optional for MVP)
- Currently the app stores images locally in `/uploads`
- To enable OBS: integrate the `esdk-obs-nodejs` package and update `middleware/upload.js`

### 4. SMS Service
- Fill in `SMS_APP_KEY`, `SMS_APP_SECRET`, `SMS_SENDER` in `.env`
- If not configured, SMS messages are logged to console (safe for demo)
