-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "preferred_departure_time" TEXT;

-- AlterTable
ALTER TABLE "journeys" ADD COLUMN     "instant_book" BOOLEAN NOT NULL DEFAULT false;
