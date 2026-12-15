-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "RideRequestStatus" AS ENUM ('OPEN', 'MATCHED', 'FULFILLED', 'CANCELLED', 'EXPIRED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "ride_requests" (
  "id" UUID NOT NULL,
  "passenger_id" UUID NOT NULL,
  "origin_location_id" UUID,
  "destination_location_id" UUID,
  "origin_name" TEXT NOT NULL,
  "origin_lat" DECIMAL(9, 6) NOT NULL,
  "origin_lng" DECIMAL(9, 6) NOT NULL,
  "destination_name" TEXT NOT NULL,
  "destination_lat" DECIMAL(9, 6) NOT NULL,
  "destination_lng" DECIMAL(9, 6) NOT NULL,
  "travel_date" TIMESTAMPTZ(6) NOT NULL,
  "preferred_time_window" TEXT,
  "seats_needed" INTEGER NOT NULL DEFAULT 1,
  "max_price_per_seat_rwf" INTEGER,
  "notes" TEXT,
  "status" "RideRequestStatus" NOT NULL DEFAULT 'OPEN',
  "matched_journey_id" UUID,
  "matched_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "ride_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ride_requests_status_travel_date_idx" ON "ride_requests"("status", "travel_date");
CREATE INDEX IF NOT EXISTS "ride_requests_passenger_id_status_idx" ON "ride_requests"("passenger_id", "status");
CREATE INDEX IF NOT EXISTS "ride_requests_matched_journey_id_idx" ON "ride_requests"("matched_journey_id");

ALTER TABLE "ride_requests"
  DROP CONSTRAINT IF EXISTS "ride_requests_passenger_id_fkey",
  ADD CONSTRAINT "ride_requests_passenger_id_fkey" FOREIGN KEY ("passenger_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ride_requests"
  DROP CONSTRAINT IF EXISTS "ride_requests_origin_location_id_fkey",
  ADD CONSTRAINT "ride_requests_origin_location_id_fkey" FOREIGN KEY ("origin_location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ride_requests"
  DROP CONSTRAINT IF EXISTS "ride_requests_destination_location_id_fkey",
  ADD CONSTRAINT "ride_requests_destination_location_id_fkey" FOREIGN KEY ("destination_location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ride_requests"
  DROP CONSTRAINT IF EXISTS "ride_requests_matched_journey_id_fkey",
  ADD CONSTRAINT "ride_requests_matched_journey_id_fkey" FOREIGN KEY ("matched_journey_id") REFERENCES "journeys"("id") ON DELETE SET NULL ON UPDATE CASCADE;
