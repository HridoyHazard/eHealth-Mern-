# eHealth – Complete Healthcare Platform

A full-stack **MERN** (MongoDB, Express, React, Node.js) healthcare platform that brings online pharmacy, doctor appointments, blood donation and emergency blood requests together in one modern, responsive application.

## Features

- **Accounts** – registration, email verification, secure sign-in (HTTP-only JWT cookie), password reset by email, profile management.
- **Online pharmacy** – browse, search, filter and sort medicines; product details, stock status and customer reviews.
- **Shopping cart & checkout** – quantity control, promo codes, shipping details, order summary and order history.
- **Payments** – PayPal (global) and AamarPay (Bangladesh) with server-side price calculation and payment callbacks.
- **Doctors & appointments** – doctor directory with specialty filters, chamber maps, multi-step booking flow, slot conflict prevention and admin approval.
- **Blood donation** – donor directory with blood-group and keyword filters, donor details, emergency blood request form and admin approval with donor contact numbers.
- **Pharmacy workspaces (SaaS)** – pharmacies register, get approved by the platform operator, run their own inventory and orders, invite staff with seat limits, and pay a monthly BDT subscription through AamarPay. Each pharmacy sees only its own data; patients order from one pharmacy per cart.
- **Admin dashboard** – overview stats, pharmacy approval/suspension and plan management, plus full CRUD for doctors, blood donors and users; appointment and blood-request approval.
- **Support chat** – optional Chat Engine integration (enabled through environment variables).
- **Modern UI** – custom design system, responsive layouts for desktop, tablet and mobile, skeleton loaders, empty states and accessible components.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, React Router 6, Redux Toolkit + RTK Query, React-Bootstrap, React Icons, SweetAlert2, React Toastify |
| Backend | Node.js, Express 4, Mongoose 7, JWT, bcryptjs, Multer, Nodemailer, Axios |
| Database | MongoDB / MongoDB Atlas |

## Getting started

### 1. Prerequisites

- Node.js 18+ and npm
- A MongoDB database (local or MongoDB Atlas)

### 2. Environment variables

Copy `.env.example` to `.env` in the project root and fill in the values:

```bash
cp .env.example .env
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | yes | `development` or `production` |
| `PORT` | no | API port (default `5000`) |
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Long random secret used to sign tokens |
| `CLIENT_URL` | no | Public URL of the React app (emails, payment redirects) |
| `SERVER_URL` | no | Public URL of the API (AamarPay callbacks) |
| `PAYPAL_CLIENT_ID` | for PayPal | PayPal JS SDK client ID |
| `AAMARPAY_STORE_ID`, `AAMARPAY_SIGNATURE_KEY`, `AAMARPAY_SANDBOX` | for AamarPay | AamarPay merchant credentials |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` | for email | SMTP settings. If omitted, new accounts are auto-verified so local development works. |
| `CHAT_ENGINE_PROJECT_ID`, `CHAT_ENGINE_PUBLIC_KEY`, `CHAT_ENGINE_PRIVATE_KEY` | for chat | Chat Engine project credentials. If omitted, the chat page shows a contact fallback. |

> `.env` is git-ignored. Never commit real credentials.

### 3. Install & run

```bash
# from the project root
npm install
npm install --prefix frontend

# optional: seed the database with demo data
# (demo accounts: admin@email.com / john@email.com / jane@email.com, password: 123456)
npm run data:import

# run API + React dev server together
npm run dev
```

- Frontend (dev): http://localhost:3000
- API: http://localhost:5000

### 4. Production build

```bash
npm run build     # installs and builds the React app into frontend/build
NODE_ENV=production npm start
```

In production the Express server serves the built React app and `/uploads`.

## Project structure

```
backend/
  config/         MongoDB connection
  controller/     Route handlers (users, medicines, doctors, blood, orders, appointments, requests)
  middleware/     Auth, error handling, rate limiting
  models/         Mongoose schemas
  routes/         Express routers
  utils/          Token generation, email, regex escaping
  seeder.js       Demo data seeder
  server.js       Express app entry point
frontend/
  public/         Static assets
  src/
    components/   Shared UI (Header, Footer, cards, steppers, admin forms)
    Screens/      Page components (store, cart, appointments, blood, admin…)
    slices/       Redux Toolkit & RTK Query slices
    assets/styles Design system (theme.css)
    utils/        Formatting and cart helpers
```

## Security & reliability highlights

- Prices and totals are always recomputed on the server; stock is validated and decremented atomically.
- Order, appointment and blood-request details are only visible to their owner or an admin.
- Passwords are hashed with bcrypt (and never re-hashed on unrelated updates); reset/activation tokens are signed, purpose-bound and time-limited.
- Auth endpoints are rate-limited; login errors do not reveal whether an email exists.
- Search inputs are escaped before building regular expressions.
- Pharmacy workspaces are isolated by organization: non-members get 403, foreign objects return 404, suspended/expired/pending rules are enforced server-side, and integration tests cover the isolation.
- Uploads are admin-only, restricted to images (JPG/PNG/WebP) and capped at 5 MB.
- Consistent JSON error handling for validation, invalid IDs, duplicate keys and expired tokens.
- Payment gateway credentials and SMTP/chat secrets come from environment variables only.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run API (nodemon) and React dev server concurrently |
| `npm run server` | Run API only |
| `npm run client` | Run React dev server only |
| `npm run build` | Build the frontend for production |
| `npm start` | Start the API server |
| `npm run data:import` | Seed demo data (includes a default pharmacy org) |
| `npm run data:destroy` | Remove seeded data |
| `npm run migrate:tenancy` | Idempotently assign existing medicines/orders to a default pharmacy org |
| `npm test` | Backend integration tests (`node:test` + `supertest`; uses `MONGO_URI_TEST` or an in-memory MongoDB) |
