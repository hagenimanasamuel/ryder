-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CARD', 'MOMO', 'PAY_ON_MEET');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('DEMO_UNAVAILABLE', 'PENDING', 'PAID');

-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "passenger_pickup_lat" DECIMAL(9,6),
ADD COLUMN     "passenger_pickup_lng" DECIMAL(9,6),
ADD COLUMN     "payment_method" "PaymentMethod" NOT NULL DEFAULT 'MOMO',
ADD COLUMN     "payment_status" "PaymentStatus" NOT NULL DEFAULT 'DEMO_UNAVAILABLE',
ADD COLUMN     "within_pickup_radius" BOOLEAN,
ALTER COLUMN "payment_arrangement_note" DROP NOT NULL;

-- AlterTable
ALTER TABLE "journeys" ADD COLUMN     "area_name" TEXT,
ADD COLUMN     "is_flexible_departure" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "pickup_radius_km" INTEGER NOT NULL DEFAULT 5,
ALTER COLUMN "pickup_description" DROP NOT NULL,
ALTER COLUMN "departure_at" DROP NOT NULL;

-- CreateTable
CREATE TABLE "messages" (
    "id" UUID NOT NULL,
    "journey_id" UUID NOT NULL,
    "booking_id" UUID,
    "sender_id" UUID NOT NULL,
    "recipient_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "source_locale" "Locale" NOT NULL DEFAULT 'en',
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "messages_journey_id_created_at_idx" ON "messages"("journey_id", "created_at");

-- CreateIndex
CREATE INDEX "messages_booking_id_created_at_idx" ON "messages"("booking_id", "created_at");

-- CreateIndex
CREATE INDEX "messages_recipient_id_read_at_idx" ON "messages"("recipient_id", "read_at");

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_journey_id_fkey" FOREIGN KEY ("journey_id") REFERENCES "journeys"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
