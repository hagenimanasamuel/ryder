-- Vehicle photos (up to 4, stored as URLs or image data URLs) and driver reviews.
ALTER TABLE "vehicles"
  ADD COLUMN IF NOT EXISTS "photo_urls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

CREATE TABLE IF NOT EXISTS "driver_reviews" (
  "id" UUID NOT NULL,
  "booking_id" UUID NOT NULL,
  "driver_profile_id" UUID NOT NULL,
  "passenger_id" UUID NOT NULL,
  "rating" INTEGER NOT NULL,
  "comment" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "driver_reviews_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "driver_reviews_booking_id_key" ON "driver_reviews"("booking_id");
CREATE INDEX IF NOT EXISTS "driver_reviews_driver_profile_id_created_at_idx" ON "driver_reviews"("driver_profile_id", "created_at");

ALTER TABLE "driver_reviews"
  DROP CONSTRAINT IF EXISTS "driver_reviews_booking_id_fkey",
  ADD CONSTRAINT "driver_reviews_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "driver_reviews"
  DROP CONSTRAINT IF EXISTS "driver_reviews_driver_profile_id_fkey",
  ADD CONSTRAINT "driver_reviews_driver_profile_id_fkey" FOREIGN KEY ("driver_profile_id") REFERENCES "driver_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "driver_reviews"
  DROP CONSTRAINT IF EXISTS "driver_reviews_passenger_id_fkey",
  ADD CONSTRAINT "driver_reviews_passenger_id_fkey" FOREIGN KEY ("passenger_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
