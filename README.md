# SwiftParcel — Courier Booking & Tracking System

A full-stack courier booking, hub management, and parcel tracking application built with **Node.js**, **Express**, **MongoDB**, and **React (Vite)**.

---

## Project Structure

```text
itue301-exam--24DIT007-A/
├── backend/                  # Express REST API & MongoDB models
│   ├── config/               # Database connection and 60s node-cache setup
│   ├── controllers/          # Auth, Hub, and Parcel request handlers
│   ├── events/               # EventEmitter for parcel lifecycle events
│   ├── listeners/            # Async SMS notification listener
│   ├── middleware/           # Auth guard, RBAC, parcel validation, logger, error handler
│   ├── models/               # Mongoose schemas (Customer, Hub, Parcel)
│   ├── routes/               # /api/v1/auth, /api/v1/hubs, /api/v1/parcels
│   ├── seed/                 # Database seed script (seedData.js)
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/                 # React + Vite SPA
│   ├── src/
│   │   ├── components/       # NavBar, ParcelCard
│   │   ├── context/          # AuthContext (JWT & role state)
│   │   ├── pages/            # LoginPage, BookParcelPage, MyParcelsPage, AgentPanel
│   │   ├── routes/           # ProtectedRoute (role-based route guard)
│   │   └── services/         # Axios API client
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
└── evidence/                 # Exam/submission artifacts directory
```

---

## Key Features

- **Authentication & Role-Based Access Control (RBAC)**
  - Public registration (`POST /api/v1/auth/register`, always assigned the `customer` role) and login (`POST /api/v1/auth/login`) using `bcryptjs` password hashing and JWT tokens (`1h` default expiry).
  - Protected routes in both the Express API (`authGuard`, `authorize`) and React Router (`ProtectedRoute`).
- **Parcel Booking & Cancellation (Customer)**
  - Book parcels from operational dispatch hubs with validation for weight (`0.1`–`30` kg) and service type (`standard` or `express`).
  - Automatic charge calculation: `round((50 + 20 * weightKg) * multiplier)` (`1x` for `standard`, `1.5x` for `express`).
  - Generates tracking IDs (`SP<timestamp><3-digit-code>`).
  - View personal bookings sorted newest first, filter by status, and cancel parcels while in `booked` status.
- **Dispatch & Hub Management (Agent)**
  - Forward-only parcel status transitions enforced server-side:
    `booked` → `in-transit` → `out-for-delivery` → `delivered`.
  - Update hub details and operational status (`isOperational`).
  - Lazy-loaded `/agent` view in the frontend via `React.lazy` and `Suspense`.
- **Caching & Event-Driven Notifications**
  - `GET /api/v1/hubs` caches hub records for 60 seconds using `node-cache` and sets the `X-Cache` response header (`HIT` / `MISS`), invalidating on hub updates.
  - Emits a `parcel-booked` event on booking creation to trigger an asynchronous simulated SMS notification log without blocking the HTTP response.

---

## Tech Stack

- **Backend:** Node.js, Express 4, MongoDB, Mongoose 8, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `node-cache`, `cors`, `dotenv`
- **Frontend:** React 18, React Router 6, Axios, Vite 6

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended; uses `node --watch` for backend dev mode)
- **MongoDB** running locally or an accessible MongoDB connection URI

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in `backend/` (based on `backend/.env.example`):

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=1h
CLIENT_URL=http://localhost:5173
```

Seed the database with sample hubs, accounts, and parcels:

```bash
npm run seed
```

Start the API server:

```bash
# Development (with file watching)
npm run dev

# Production
npm start
```

The backend runs on `http://localhost:5000` by default.

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file in `frontend/` (based on `frontend/.env.example`):

```env
VITE_API_URL=http://localhost:5000
```

Start the Vite development server:

```bash
npm run dev
```

The frontend runs on `http://localhost:5173` by default. To build for production:

```bash
npm run build
npm run preview
```

---

## Seeded Demo Accounts

Running `npm run seed` in `backend/` populates 4 hubs (3 operational, 1 non-operational), 3 sample parcels, and the following accounts:

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| `customer` | Aarav Sharma | `aarav@swiftparcel.local` | `Customer@123` |
| `customer` | Priya Nair | `priya@swiftparcel.local` | `Customer@123` |
| `agent` | Rohan Verma | `agent@swiftparcel.local` | `Agent@123` |

---

## API Endpoints

Base path: `/api/v1`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new `customer` account |
| `POST` | `/auth/login` | Public | Authenticate user and receive a JWT |
| `GET` | `/hubs` | Public | List all hubs (60s cached, sets `X-Cache`) |
| `PATCH` | `/hubs/:id` | `agent` | Update hub fields and invalidate hubs cache |
| `POST` | `/parcels` | `customer` | Book a new parcel from an operational hub |
| `GET` | `/parcels/my` | `customer` | List authenticated customer's parcels |
| `PATCH` | `/parcels/:id/cancel` | `customer` (owner) | Cancel a parcel in `booked` status |
| `PATCH` | `/parcels/:id/status` | `agent` | Advance parcel to the next valid status |
