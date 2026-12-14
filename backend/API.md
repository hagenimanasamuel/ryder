# Ryder REST API Reference

Base URL: `/api`

All responses follow a uniform envelope:
- Success: `{ "ok": true, "data": { ... }, "meta": { ... } }`
- Error: `{ "ok": false, "error": { "code": "...", "message": "...", "details": ... } }`

## Health & Real-Time Events

- `GET /api/health` - Liveness check
- `GET /api/health/ready` - PostgreSQL connectivity check
- `GET /api/events` - Authenticated Server-Sent Events stream (`message:new`, `booking:updated`, `verification:updated`)

## Authentication & Profile

- `POST /api/auth/register` - Register `PASSENGER` or `DRIVER` account (`ADMIN` cannot be registered via API); sets HTTP-only session cookie
- `POST /api/auth/login` - Authenticate with email and password; sets HTTP-only session cookie
- `POST /api/auth/logout` - Clear session cookie
- `GET /api/auth/me` - Get authenticated user and profile (`requireAuth`)
- `PATCH /api/profile` - Update name, phone, preferred locale, and passenger profile (`requireAuth`)

## Locations & Public Ride Discovery

- `GET /api/locations` - List reference locations
- `GET /api/journeys` - Search & filter available trips (`originLocationId`, `area`, `destination`, `date`, `minSeats`, `sort=soonest|cheapest`, `page`, `limit`), supporting flexible departures and pickup coverage ranges
- `GET /api/journeys/:id` - View trip details, pickup range, driver info, and vehicle info

## Driver Operations (`DRIVER` or `ADMIN`)

- `GET /api/driver/profile` - Get driver profile, vehicles, and verification history
- `PUT /api/driver/profile` - Create or update driver license and bio
- `POST /api/driver/verification` - Submit driver profile for administrator review
- `GET /api/driver/vehicles` - List driver vehicles
- `POST /api/driver/vehicles` - Register a vehicle
- `PATCH /api/driver/vehicles/:id` - Edit a vehicle, including `photoUrls` (up to 4 images)
- `GET /api/drivers/:driverProfileId/reviews` - Driver rating average and latest reviews
- `POST /api/bookings/:id/review` - Passenger rates the driver after a completed ride (`rating` 1-5, optional `comment`)
- `GET /api/bookings/:id/review` - The review for this booking, or `null`
- `GET /api/driver/journeys` - List driver's trips
- `POST /api/journeys` - Publish a flexible or scheduled trip with area name and pickup radius (km)
- `PATCH /api/journeys/:id` - Edit an available trip
- `POST /api/journeys/:id/cancel` - Cancel a trip and its pending/confirmed bookings
- `PATCH /api/journeys/:id/status` - Transition trip to `IN_PROGRESS` or `COMPLETED`
- `GET /api/driver/bookings` - View passenger booking requests and shared pickup pins

## Bookings, Messaging & Reports (`requireAuth`)

- `POST /api/bookings` - Request seats with optional shared pickup pin (`passengerPickupLat`, `passengerPickupLng`) and payment method (`MOMO`, `CARD`, `PAY_ON_MEET`)
- `GET /api/bookings/me` - List authenticated passenger's bookings
- `GET /api/bookings/:id` - View booking details
- `GET /api/bookings/:id/payment` - Check a pending mobile-money payment with KEYYPRESS and return the booking
- `POST /api/bookings/:id/respond` - Driver accepts or rejects a `PENDING` booking (`{ "action": "ACCEPT" | "REJECT" }`)
- `POST /api/bookings/:id/cancel` - Passenger cancels a `PENDING` or `CONFIRMED` booking (restores seats if confirmed)
- `GET /api/messages/threads` - List conversation threads with unread counts
- `GET /api/messages/unread-count` - Get total unread messages count
- `GET /api/messages/thread?journeyId=...&peerUserId=...` - Fetch thread messages and mark read
- `POST /api/messages` - Send a message to driver or passenger
- `POST /api/messages/:id/understand` - Translate a message into `targetLocale` (`en`, `rw`, `ar`)
- `POST /api/reports` - Submit a safety or suspicious activity report
- `GET /api/reports/me` - List reports submitted by current user

## Administration (`ADMIN` only)

- `GET /api/admin/overview` - Platform activity counts
- `GET /api/admin/users` - List users
- `PATCH /api/admin/users/:id/status` - Set user status (`ACTIVE`, `SUSPENDED`, `DEACTIVATED`)
- `GET /api/admin/verifications` - List driver profiles and verification submissions
- `POST /api/admin/verifications/:driverProfileId/review` - Approve or reject driver verification
- `GET /api/admin/vehicles` - List registered vehicles
- `GET /api/admin/journeys` - List trips
- `POST /api/admin/journeys/:id/cancel` - Cancel a scheduled trip
- `GET /api/admin/bookings` - List bookings
- `GET /api/admin/reports` - List user reports
- `PATCH /api/admin/reports/:id` - Update report status (`IN_REVIEW`, `RESOLVED`, `DISMISSED`)
