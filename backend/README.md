# Ryder Backend

Independent Node.js + Express + TypeScript + Prisma + PostgreSQL REST API for Ryder.

## Automatic First-Run Setup

When starting the server (`npm run dev` or `npm start`), `initializeDatabase()` automatically:
1. Verifies PostgreSQL connectivity (`SELECT 1`).
2. Applies pending Prisma migrations safely under a PostgreSQL advisory lock (when `AUTO_MIGRATE_ON_STARTUP=true`).
3. Seeds reference locations when the `locations` table is empty (when `AUTO_SEED_ON_STARTUP=true`).
4. Creates the initial `ADMIN` account using `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` from `.env` if that user does not yet exist.

## Commands

```bash
npm install
npm run dev         # Start API on http://localhost:4000 (auto-migrates, seeds, and bootstraps admin)
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint
npm test            # Vitest + Supertest suite
npm run build       # Compile TypeScript to dist/
npm start           # Run compiled dist/server.js
```
