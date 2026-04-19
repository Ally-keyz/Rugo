# 🏠 Rwanda Housing Platform — Backend API

A professional NestJS + MongoDB REST API for renting and buying houses in Rwanda.

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | NestJS (TypeScript) |
| Database | MongoDB + Mongoose |
| Auth | JWT + Passport |
| File Upload | Cloudinary |
| Maps | OpenStreetMap + Nominatim (FREE) |
| Payment | Itecpay |
| Notifications | WhatsApp Cloud API |
| Security | bcrypt, Rate Limiting, Role Guards |

---

## ⚡ Quick Start

### 1. Clone & Install
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Fill in all values in .env
```

### 3. Run Development Server
```bash
npm run start:dev
```

### 4. Build for Production
```bash
npm run build
npm run start:prod
```

---

## 🔐 Environment Variables

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | JWT signing secret |
| `JWT_EXPIRES_IN` | Token expiry (e.g. `7d`) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `ITECPAY_API_KEY` | Itecpay API key |
| `ITECPAY_BASE_URL` | `https://pay.itecpay.rw/api` |
| `WHATSAPP_API_TOKEN` | WhatsApp Cloud API Bearer token |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp Phone Number ID |
| `LISTING_FEE` | Listing fee in RWF (default: 1000) |

---

## 📚 API Reference

All endpoints are prefixed with `/api/v1`.

### 🔑 Auth
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/auth/register` | Public | Register new user |
| POST | `/auth/login` | Public | Login, returns JWT |

**Register body:**
```json
{
  "fullName": "Jean Pierre",
  "phone": "0788123456",
  "email": "jp@example.com",
  "password": "securePass123",
  "preferredLanguage": "en"
}
```

**Login body:**
```json
{
  "identifier": "0788123456",
  "password": "securePass123"
}
```

---

### 🏪 Seller Flow
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/seller/apply` | User (JWT) | Apply to become seller |
| GET | `/seller/my-application` | User (JWT) | Check application status |
| GET | `/admin/sellers?status=pending` | Admin | List all applications |
| PATCH | `/admin/sellers/:id/approve` | Admin | Approve seller |
| PATCH | `/admin/sellers/:id/reject` | Admin | Reject seller |

**Apply as seller (multipart/form-data):**
```
nationalIdNumber: 1199880012345678   (16 digits)
phone: 0788123456
profilePicture: [image file]
```

> After approval: user.role = "seller", user.isVerifiedSeller = true
> WhatsApp notification is sent to the seller.

---

### 💰 Payments
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/payments/listing` | Seller | Pay 1000 RWF listing fee |
| POST | `/payments/booking` | User (JWT) | Pay booking fee for a property |
| GET | `/payments/my` | User (JWT) | My payment history |
| GET | `/payments/all` | Admin | All payments |

**Listing payment body:**
```json
{ "phone": "0788123456" }
```

**Booking payment body:**
```json
{
  "propertyId": "64f1a2b3c4d5e6f7a8b9c0d1",
  "phone": "0788123456"
}
```

---

### 🏠 Properties
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/properties` | Seller | Create listing (7+ images, fee paid) |
| GET | `/properties/near` | Public | Search by GPS + price + type |
| GET | `/properties/geocode?q=Kigali` | Public | OpenStreetMap autocomplete |
| GET | `/properties/reverse-geocode?lat=&lng=` | Public | Reverse geocoding |
| GET | `/properties/my` | Seller | My listings |
| GET | `/properties/:id` | Public/Auth | Property details |
| PATCH | `/properties/:id/availability` | Seller | Toggle availability |
| DELETE | `/properties/:id` | Seller/Admin | Delete listing |

**Create property (multipart/form-data):**
```
title: "3 bedroom house in Kigali"
description: "Modern house near Kigali Convention Center"
type: rent                (rent | sale)
price: 350000
longitude: 30.0588
latitude: -1.9441
address: "KG 123 St, Kacyiru"
region: "Kigali"
district: "Gasabo"
sector: "Kacyiru"
bookingFee: 2000
images: [file1, file2, file3, file4, file5, file6, file7]  (min 7)
```

**Nearby search query params:**
```
GET /api/v1/properties/near?lat=-1.9441&lng=30.0588&radius=5000&minPrice=100000&maxPrice=500000&type=rent&page=1&limit=10
```

> If user has NOT paid booking fee → seller phone/email is hidden.
> If user HAS paid booking fee → full seller contact is returned.

---

### 📅 Bookings
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/bookings` | User (JWT) | Book a property (triggers payment) |
| GET | `/bookings/my` | User (JWT) | My bookings |
| GET | `/bookings/property/:id` | Seller | Bookings on my property |
| GET | `/bookings/all` | Admin | All bookings |

**Create booking body:**
```json
{
  "propertyId": "64f1a2b3c4d5e6f7a8b9c0d1",
  "phone": "0788123456"
}
```

> Booking triggers Itecpay payment, then unlocks seller contact.
> WhatsApp notifications sent to both buyer and seller.

---

## 🌍 Response Format

Every response follows this bilingual structure:

```json
{
  "success": true,
  "message": {
    "en": "Property listed successfully.",
    "rw": "Inzu yatangajwe neza."
  },
  "data": { ... }
}
```

---

## 🔒 Roles & Permissions

| Role | Permissions |
|------|-------------|
| `user` | Register, login, search properties, book properties |
| `seller` | All user permissions + create/manage listings, pay listing fee |
| `admin` | All permissions + approve/reject sellers, view all data |

**To create an admin:** Set `role: "admin"` directly in MongoDB for a user document.

---

## 🗺️ Location System (Free — OpenStreetMap)

**Autocomplete search:**
```
GET /api/v1/properties/geocode?q=Kacyiru+Kigali
```

**Reverse geocode (coords → address):**
```
GET /api/v1/properties/reverse-geocode?lat=-1.9441&lng=30.0588
```

**Nearby property search (geospatial):**
```
GET /api/v1/properties/near?lat=-1.9441&lng=30.0588&radius=5000
```
Uses MongoDB `$near` with `2dsphere` index for high-performance spatial queries.

---

## 📋 Database Schemas

- **User** — fullName, phone, email, password (hashed), role, isVerifiedSeller
- **SellerApplication** — userId, nationalIdNumber (16 digits), profilePicture, status
- **Property** — sellerId, title, type, price, images (min 7), location (GeoJSON Point)
- **Booking** — propertyId, userId, bookingFee, paymentStatus
- **Payment** — userId, propertyId, type, amount, phone, status, externalReference

---

## 📱 WhatsApp Notifications

Sent automatically on:
- ✅ Seller application approved
- ❌ Seller application rejected
- 🏠 Property booked (buyer gets seller contact)
- 📣 Seller gets notified of new booking
- 💰 Payment success confirmation

---

## 🛡️ Security Features

- **bcrypt** password hashing (12 rounds)
- **JWT** authentication on all protected routes
- **Role-based** access control (user / seller / admin)
- **Rate limiting** — 100 req/min per IP
- **Image validation** — JPEG, PNG, WebP only, max 5MB each
- **Rwanda National ID** validation — must be exactly 16 digits
- **Rwanda phone** validation — 0788XXXXXX or +250788XXXXXX format

---

## 📁 Project Structure

```
src/
├── auth/               # JWT auth, login, register
├── users/              # User schema + service
├── sellers/            # Seller applications + admin review
├── properties/         # Property listings + geospatial search
├── bookings/           # Booking management
├── payments/           # Itecpay integration
├── whatsapp/           # WhatsApp Cloud API notifications
├── config/             # Cloudinary + Multer config
├── common/
│   ├── guards/         # JWT + Roles guards
│   ├── decorators/     # @Roles, @Public, @CurrentUser
│   ├── filters/        # Global exception filter
│   └── pipes/          # Rwanda ID validation pipe
├── app.module.ts
└── main.ts
```
