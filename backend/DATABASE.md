# Ryder Database Architecture (PostgreSQL & Prisma)

## Overview

Ryder uses PostgreSQL with Prisma ORM (`backend/prisma/schema.prisma`) and version-controlled SQL migrations (`backend/prisma/migrations/`).

## Core Tables

- `users`: User accounts, bcrypt password hashes, `role` (`PASSENGER`, `DRIVER`, `ADMIN`), `status` (`ACTIVE`, `SUSPENDED`, `DEACTIVATED`), `preferred_locale` (`en`, `rw`, `ar`), and optional `phone` / `phone_verified` fields ready for future Rwanda phone OTP verification.
- `passenger_profiles`: Optional university/organization and emergency contact info.
- `driver_profiles`: Driving license number, expiry date, optional ID last 4 digits, languages spoken, and explicit `verification_status` (`UNVERIFIED`, `PENDING`, `VERIFIED`, `REJECTED`).
- `driver_verifications`: Audit trail of verification submissions and administrator reviews.
- `vehicles`: Driver vehicles with unique `plate_number`, `seat_capacity`, and active status.
- `locations`: Reference locations across Rwanda (default reference: `INES-Ruhengeri Campus` at `-1.4998, 29.6088`). Coordinates use `DECIMAL(9, 6)`.
- `journeys`: Scheduled rides with UTC `TIMESTAMPTZ(6)` departure time, integer `price_per_seat_rwf` (no IEEE floating-point currency), `total_seats`, `available_seats`, and `status`.
- `bookings`: Seat requests with `PENDING`, `CONFIRMED`, `REJECTED`, `CANCELLED`, `COMPLETED` statuses and explicit `payment_arrangement_note`.
- `user_reports`: Safety/suspicious activity reports reviewed by administrators.
- `notifications`: Localized notification records.

## Concurrency & Seat Integrity

Booking requests and driver acceptance/cancellation run inside `prisma.$transaction` with PostgreSQL `SELECT ... FOR UPDATE` row locks on the target `journeys` and `bookings` rows. This guarantees concurrent booking approvals cannot overbook seats.

## Migrations & Seeding

1. Create your database in PostgreSQL (for example `CREATE DATABASE ryder_dev;`).
2. Set `DATABASE_URL` in `backend/.env`.
3. Apply migrations:
   ```bash
   npm run prisma:deploy
   ```
4. Seed Rwanda reference locations (safe and idempotent via `upsert`; contains no fake rides):
   ```bash
   npm run prisma:seed
   ```
5. Startup initialization (`src/config/database.ts`) verifies connectivity with `SELECT 1`. If `AUTO_MIGRATE_ON_STARTUP=true` is enabled for single-node environments, it acquires a PostgreSQL advisory lock (`pg_advisory_lock`) before invoking `prisma migrate deploy` so concurrent instances cannot race. Production multi-instance deployments should run `npm run prisma:deploy` once per release before starting workers.
