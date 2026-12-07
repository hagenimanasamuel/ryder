# Ryder REST API Reference

Base URL: `/api`

All responses follow a uniform envelope:
- Success: `{ "ok": true, "data": { ... }, "meta": { ... } }`
- Error: `{ "ok": false, "error": { "code": "...", "message": "...", "details": ... } }`

## Health

- `GET /api/health` - Liveness check
- `GET /api/health/ready` - PostgreSQL connectivity check

## Authentication & Profile

- `POST /api/auth/register` - Register `PASSENGER` or `DRIVER` account (`ADMIN` cannot be registered via API); sets HTTP-only session cookie
- `POST /api/auth/login` - Authenticate with email and password; sets HTTP-only session cookie
- `POST /api/auth/logout` - Clear session cookie
- `GET /api/auth/me` - Get authenticated user and profile (`requireAuth`)
- `PATCH /api/profile` - Update name, phone, preferred locale, and passenger profile (`requireAuth`)

## Locations & Public Ride Discovery

- `GET /api/locations` - List Rwanda reference locations (INES-Ruhengeri default first)
- `GET /api/journeys` - Search & filter `SCHEDULED` journeys (`originLocationId`, `destination`, `date` in `Africa/Kigali`, `minSeats`, `sort=soonest|cheapest`, `page`, `limit`)
- `GET /api/journeys/:id` - View journey details, driver verification status, vehicle info, and direct RWF payment terms

## Driver Operations (`DRIVER` or `ADMIN`)

- `GET /api/driver/profile` - Get driver profile, vehicles, and verification history
- `PUT /api/driver/profile` - Create or update driver license and bio
- `POST /api/driver/verification` - Submit driver profile for administrator review
- `GET /api/driver/vehicles` - List driver vehicles
- `POST /api/driver/vehicles` - Register a vehicle
- `PATCH /api/driver/vehicles/:id` - Update or toggle active status on owned vehicle
- `GET /api/driver/journeys` - List driver's journeys
- `POST /api/journeys` - Publish a new journey
- `PATCH /api/journeys/:id` - Edit a scheduled journey
- `POST /api/journeys/:id/cancel` - Cancel a scheduled journey and its pending/confirmed bookings
- `PATCH /api/journeys/:id/status` - Transition journey to `IN_PROGRESS` or `COMPLETED`
- `GET /api/driver/bookings` - View passenger booking requests for driver's journeys

## Bookings & Reports (`requireAuth`)

- `POST /api/bookings` - Request seats on a journey (prevents booking own journey and checks availability under row lock)
- `GET /api/bookings/me` - List authenticated passenger's bookings
- `GET /api/bookings/:id` - View booking details (passenger, journey driver, or admin only)
- `POST /api/bookings/:id/respond` - Driver accepts or rejects a `PENDING` booking (`{ "action": "ACCEPT" | "REJECT" }`)
- `POST /api/bookings/:id/cancel` - Passenger cancels a `PENDING` or `CONFIRMED` booking (restores seats if confirmed)
- `POST /api/reports` - Submit a safety or suspicious activity report
- `GET /api/reports/me` - List reports submitted by current user

## Administration (`ADMIN` only)

- `GET /api/admin/overview` - Platform activity counts
- `GET /api/admin/users` - List users
- `PATCH /api/admin/users/:id/status` - Set user status (`ACTIVE`, `SUSPENDED`, `DEACTIVATED`)
- `GET /api/admin/verifications` - List driver profiles and verification submissions
- `POST /api/admin/verifications/:driverProfileId/review` - Approve or reject driver verification
- `GET /api/admin/vehicles` - List registered vehicles
- `GET /api/admin/journeys` - List journeys
- `POST /api/admin/journeys/:id/cancel` - Cancel a scheduled journey
- `GET /api/admin/bookings` - List bookings
- `GET /api/admin/reports` - List user reports
- `PATCH /api/admin/reports/:id` - Update report status (`IN_REVIEW`, `RESOLVED`, `DISMISSED`)
