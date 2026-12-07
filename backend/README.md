# Ryder Backend

Independent Node.js + Express + TypeScript + Prisma + PostgreSQL REST API for Ryder.

## Architecture

Layered structure inside `src/`:
- `routes/` - HTTP route definitions and auth/role/rate-limit middleware wiring
- `controllers/` - Request parsing (Zod) and HTTP response formatting
- `services/` - Business rules and domain validations
- `repositories/` - Prisma queries and transactional PostgreSQL operations (`SELECT ... FOR UPDATE`)
- `validators/` - Zod request schemas
- `middleware/` - Authentication (`requireAuth`, `requireRole`), rate limiting, and centralized error handling

## Commands

```bash
npm install
npm run prisma:generate   # Generate Prisma Client
npm run prisma:deploy     # Apply pending migrations safely
npm run prisma:seed       # Seed Rwanda reference locations (INES-Ruhengeri, Musanze, Kigali, Rubavu)
npm run dev               # Start API on http://localhost:4000
npm run typecheck         # tsc --noEmit
npm run lint              # ESLint
npm test                  # Vitest + Supertest suite
npm run build             # Compile TypeScript to dist/
```

## Bootstrapping the First Admin Account

Admin accounts cannot be created via public registration. Create the first admin securely via environment variables:

```bash
ADMIN_EMAIL=admin@ryder.rw ADMIN_PASSWORD=replace_with_strong_password ADMIN_NAME="Ryder Admin" npm run admin:bootstrap
```
