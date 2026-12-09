# Ryder Engineering & Product Rules (`AGENTS.md`)

Permanent rules for developing, designing, testing, and maintaining Ryder. Consult this file before every phase and commit.

## 1. Product Identity & Target Market
- **Product**: Ryder — digital ride-sharing platform connecting passengers with private-car drivers who have available seats.
- **Initial Market**: International students at INES-Ruhengeri, Musanze, Rwanda (expanding across Rwanda: Musanze, Kigali, Rubavu).
- **Real Problems Addressed**: Long walks to car parks (50-60 min), time spent finding cars, language barriers (English, Kinyarwanda, Arabic), uncertainty about seats/prices/destinations, scams, driver delays, and *ikimenyane* (unfair allocation).
- **Payments Policy (MVP)**: Online Card/MoMo checkout runs in demonstration mode (creating real driver booking requests while informing the passenger that online payment processing is temporarily unavailable). Do not display "direct passenger-driver arrangements in RWF" or "Ryder does not process online payments" disclaimers across the UI.

## 2. Strict Root Directory Structure
- Root (`ryder/`) may contain **only TWO** application folders:
  - `frontend/` (React + Vite + TypeScript)
  - `backend/` (Node.js + Express + TypeScript + Prisma + PostgreSQL)
- **Forbidden root folders**: `apps/`, `packages/`, `shared/`, `server/`, `client/`, `database/`, `mobile/`, `docs/`.
- Keep `frontend/` and `backend/` completely independent with separate `package.json`, `tsconfig.json`, `.env.example`, and `README.md`.

## 3. Brand Identity, Logo & Centralized Design System
- **Logo Assets** (located in `frontend/public/assets/brand/`):
  - `logo.png`: 2000x2000 transparent PNG, white wordmark `Ryder`.
  - `logo_bg.png`: 2000x2000 PNG, white wordmark `Ryder` on `#16284D` background.
  - Never recreate, redesign, recolor, crop, stretch, or replace the wordmark. Never invent a symbol or add decorative logo variants. Never translate the `Ryder` brand name.
- **Header & Brand Color**: Top navigation header uses pure white (`#FFFFFF`) background with `logo_bg.png` (`#16284D` navy square with white `Ryder` wordmark). Primary brand blue (`--color-brand: #16284D`) is applied to primary buttons, active indicators, map pins/routes, and accents.
- **Centralized Tokens** (`frontend/src/index.css`):
  - Define `--color-brand`, `--color-brand-foreground`, `--color-background`, `--color-surface`, `--color-text`, `--color-muted`, `--color-border`, `--font-family-sans`, radii, spacing, and shadows in one central CSS file.
  - Define `--font-family-sans` once and apply globally to `html, body, button, input, textarea, select`. Include clean Arabic font fallback (e.g., `"Inter", "Noto Sans Arabic", "Tahoma", sans-serif`). Never override font families in individual components.

## 4. UI/UX & Anti-AI-Slop Rules
- **Landing Page = Ride Discovery First**: No marketing hero banner, no promotional headline, no "Get Started" CTA, no three-card feature grid, no background stock photo. Open directly into compact nav + search/filter bar + interactive Rwanda map + live available rides list.
- **Strictly Forbidden**:
  - Em dashes (`—` or `--` used as prose em dash) in UI copy.
  - Sparkles, magic-wand, or decorative AI icons.
  - Unnecessary gradients, excessive shadows, excessive rounded cards, floating decorative elements.
  - Fake statistics, fake testimonials, fake customer logos, fake ride availability, placeholder data presented as real.
  - Marketing clichés ("Revolutionizing transportation", "The future of mobility", "Experience seamless journeys", "Your journey starts here").
- **Purposeful UI**: Use Lucide icons only to communicate concrete actions/states. Keep map and ride list synchronized. Request geolocation explicitly; fallback to manual selection / INES-Ruhengeri reference (`-1.4998, 29.6088`) when denied.

## 5. Internationalization (i18n) & RTL
- Required locales: `en` (default/fallback), `rw` (Kinyarwanda), `ar` (Arabic with full `dir="rtl"` support).
- Namespaces in `frontend/src/i18n/locales/{en,rw,ar}/`: `common.json`, `auth.json`, `rides.json`, `bookings.json`, `driver.json`, `admin.json`.
- Zero hardcoded English strings in React components.
- Switching to `ar` must update `document.documentElement.dir = "rtl"`, `lang = "ar"`, directional spacing/icons, and locale-aware date/number formatting.

## 6. Backend, Database & Security Rules
- Strict layering: `routes -> controllers -> services -> repositories -> Prisma/PostgreSQL`, with Zod request validation and centralized error middleware.
- **Currency**: Store prices in integer/decimal RWF (`Int` or `Decimal(10, 2)` — never IEEE float).
- **Timestamps**: Store UTC in PostgreSQL (`DateTime @db.Timestamptz(6)`), format in `Africa/Kigali` / user locale on display.
- **Migrations**: Use version-controlled Prisma migrations (`prisma migrate dev` / `prisma migrate deploy`). Never use `db push` or `migrate reset` in production. Prevent concurrent startup migration races.
- **Bookings & Concurrency**: Use serializable/row-locked PostgreSQL transactions (`SELECT ... FOR UPDATE` or atomic conditional update inside `prisma.$transaction`) to prevent seat overbooking. Never allow users to book their own journeys.
- **Auth & RBAC**: Password hashing via `bcrypt`/`argon2`, HTTP-only secure session/JWT cookies or bearer tokens with CSRF/CORS/rate-limiting protections, strict backend role checks (`PASSENGER`, `DRIVER`, `ADMIN`). Never expose unverified drivers as verified. Never hardcode admin credentials.
- **Seeding**: Keep reference locations separate from demonstration rides; never mix fake demo rides into production availability.

## 7. Git & Quality Workflow
- Commit each completed feature independently using Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `test(scope): ...`, `docs(scope): ...`).
- Before every commit: run typecheck (`tsc --noEmit`), lint, relevant tests, and build.
- Never commit `.env` files, secrets, `node_modules/`, or build artifacts (`dist/`).
- Never force-push, rewrite history, or push to remote without explicit user authorization.
