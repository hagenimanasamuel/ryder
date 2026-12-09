# Ryder

Ryder connects passengers with private-car drivers who have available seats on flexible area trips and intercity routes, with real-time messaging, multilingual translation ("Understand"), and interactive road-route mapping.

## Project Structure

This repository contains two independent application folders:

- `frontend/` - React 19, Vite, TypeScript, Tailwind CSS, React Router, React Hook Form, Zod, `i18next` (`en`, `rw`, `ar` with RTL), and Leaflet interactive maps with OSRM road routing, pickup boundaries, satellite/street toggle, and fullscreen mode.
- `backend/` - Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, Zod, `bcryptjs`, `jsonwebtoken` (HTTP-only session cookies + bearer token support), SSE real-time events, and Vitest/Supertest tests.

## Quick Start (Local Development)

On first run, the backend automatically applies pending migrations (advisory-locked), seeds reference locations if empty, and creates the initial `ADMIN` account when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in `backend/.env`.

1. Configure `backend/.env` (from `backend/.env.example`) with your PostgreSQL `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
2. Start the backend:
   ```bash
   cd backend
   npm install
   npm run dev
   ```
3. Start the frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`.

## Configuration Checklist

### 1. Required for Local Development
- `backend/.env`:
  - `DATABASE_URL`: PostgreSQL connection string (for example `postgresql://postgres:<password>@localhost:5432/ryder_dev?schema=public`).
  - `JWT_SECRET`: Random secret string (minimum 16 characters; 32+ recommended).
  - `CORS_ORIGIN`: Frontend origin (`http://localhost:5173`).
  - `AUTO_MIGRATE_ON_STARTUP=true` & `AUTO_SEED_ON_STARTUP=true`: Automatically initializes schema and reference locations on first run.
  - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`: Automatically creates the initial `ADMIN` user on startup if not found.

### 2. Required for Production
- Managed PostgreSQL database with SSL (`DATABASE_URL` with `?sslmode=require`).
- Strong `JWT_SECRET` (32+ random bytes) and strong `ADMIN_PASSWORD`.
- `NODE_ENV=production`, `CORS_ORIGIN=https://your-frontend-domain`, `TRUST_PROXY=true` (when behind a reverse proxy).
- For multi-worker deployments, run `npm run prisma:deploy` in the release step and set `AUTO_MIGRATE_ON_STARTUP=false`.

### 3. Optional Integrations
- `TRANSLATE_API_URL`: Optional LibreTranslate-compatible endpoint for message translation (`POST /api/messages/:id/understand`); falls back to the built-in `en`/`rw`/`ar` phrase translator automatically when unset.
- `VITE_MAP_TILE_URL`, `VITE_SATELLITE_TILE_URL`, `VITE_ROUTING_URL`: Override default OpenStreetMap, Esri Satellite, or OSRM routing endpoints.

### 4. Future Enhancements
- Rwanda Phone OTP verification (SMS gateway such as Africa's Talking / MTN / Airtel).
- Live Mobile Money (MoMo) and Card payment gateway settlement (currently demonstrated in checkout with a temporary unavailable notice while creating real driver booking requests).
