# Ryder Production Deployment Guide

## 1. Provision PostgreSQL

- Provision a PostgreSQL 16+ database with SSL enabled.
- Obtain the connection string (`DATABASE_URL=postgresql://user:pass@host:5432/ryder?sslmode=require`).

## 2. Backend Build & Migration Step

From `backend/`:

```bash
npm ci
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed
npm run build
```

Bootstrap the initial administrator account once (never commit credentials):

```bash
ADMIN_EMAIL=admin@yourdomain.rw ADMIN_PASSWORD=strong_unique_password npm run admin:bootstrap
```

Start the compiled server:

```bash
NODE_ENV=production node dist/server.js
```

### Required Backend Environment Variables (Production)
- `NODE_ENV=production`
- `PORT=4000` (or platform-assigned port)
- `DATABASE_URL` (SSL PostgreSQL URI)
- `JWT_SECRET` (strong random secret, 32+ chars)
- `COOKIE_NAME=ryder_session`
- `CORS_ORIGIN=https://app.yourdomain.rw` (exact frontend origin for credentialed cookies)
- `TRUST_PROXY=true` (when behind Nginx, Render, Railway, Fly.io, or Cloud Run)
- `AUTO_MIGRATE_ON_STARTUP=false` (run `prisma migrate deploy` in the release step)

## 3. Frontend Build & Hosting

From `frontend/`:

```bash
npm ci
npm run build
```

Deploy `frontend/dist/` to any static host or CDN (Cloudflare Pages, Netlify, Vercel, Nginx) configured with SPA fallback (`/* -> /index.html`).

### Required Frontend Environment Variables (Build-time)
- `VITE_API_BASE_URL=https://api.yourdomain.rw/api`
- `VITE_MAP_TILE_URL` (use a dedicated OSM tile provider URL for production scale)
- `VITE_MAP_ATTRIBUTION`
