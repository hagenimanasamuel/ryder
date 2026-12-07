# Ryder

Ryder is a digital ride-sharing platform connecting passengers with private-car drivers who have available seats on planned journeys in Rwanda, starting with international students at INES-Ruhengeri in Musanze and routes across Musanze, Kigali, and Rubavu.

## Project Structure

This repository contains two independent application folders:

- `frontend/` - React 19, Vite, TypeScript, Tailwind CSS, React Router, React Hook Form, Zod, `i18next` (`en`, `rw`, `ar` with RTL), and Leaflet interactive maps.
- `backend/` - Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, Zod, `bcryptjs`, `jsonwebtoken` (HTTP-only session cookies + bearer token support), and Vitest/Supertest tests.

## Quick Start (Local Development)

1. Configure and start PostgreSQL locally.
2. Set up the backend:
   - Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` and `JWT_SECRET`.
   - From `backend/`:
     - `npm install`
     - `npm run prisma:generate`
     - `npm run prisma:deploy`
     - `npm run prisma:seed`
     - `npm run dev`
3. Set up the frontend:
   - Copy `frontend/.env.example` to `frontend/.env` if overriding defaults.
   - From `frontend/`:
     - `npm install`
     - `npm run dev`
4. Open `http://localhost:5173`.

## Configuration Checklist

### 1. Required for Local Development
- `backend/.env`:
  - `DATABASE_URL`: PostgreSQL connection string (for example `postgresql://postgres:<password>@localhost:5432/ryder_dev?schema=public`).
  - `JWT_SECRET`: Random secret string (minimum 16 characters; 32+ recommended).
  - `CORS_ORIGIN`: Frontend origin (`http://localhost:5173`).
- Create the first administrator account using the CLI script (never hardcoded):
  - `ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run admin:bootstrap` inside `backend/`.

### 2. Required for Production
- Managed PostgreSQL database with SSL (`DATABASE_URL` with `?sslmode=require`).
- Strong `JWT_SECRET` (32+ random bytes).
- `NODE_ENV=production`, `CORS_ORIGIN=https://your-frontend-domain`, `TRUST_PROXY=true` (if behind a reverse proxy/load balancer so secure cookies and rate limiters work properly).
- Run `npm run prisma:deploy` during deployment before starting multiple server instances (keep `AUTO_MIGRATE_ON_STARTUP=false` in multi-worker setups).

### 3. Optional Integrations
- `VITE_MAP_TILE_URL` and `VITE_MAP_ATTRIBUTION`: Override default public OpenStreetMap tiles (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`) with a commercial/dedicated OSM tile provider when scaling beyond OSM's free tile usage policy.
- `VITE_ROUTING_URL`: Optional OSRM-compatible routing endpoint.

### 4. Future Enhancements
- Rwanda Phone OTP verification (SMS gateway such as Africa's Talking / MTN / Airtel). The `users` table already includes `phone` and `phone_verified`.
- Transactional email notifications (SMTP / Resend / Postmark).
- Online mobile money payment integration (the current MVP intentionally uses direct passenger-driver RWF arrangements without online payment processing or commission fees).

## Documentation

- [Frontend Guide](frontend/README.md)
- [Backend Guide](backend/README.md)
- [Database Architecture & Migrations](backend/DATABASE.md)
- [REST API Reference](backend/API.md)
- [Deployment Guide](backend/DEPLOYMENT.md)
