-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "arrival_verified_by_gps" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "arrived_at" TIMESTAMPTZ(6),
ADD COLUMN     "auto_complete_at" TIMESTAMPTZ(6),
ADD COLUMN     "completed_at" TIMESTAMPTZ(6),
ADD COLUMN     "completed_by" TEXT,
ADD COLUMN     "dispute_reason" TEXT,
ADD COLUMN     "disputed_at" TIMESTAMPTZ(6),
ADD COLUMN     "distance_to_destination_m" INTEGER,
ADD COLUMN     "driver_completed_at" TIMESTAMPTZ(6),
ADD COLUMN     "last_passenger_accuracy_m" INTEGER,
ADD COLUMN     "last_passenger_lat" DECIMAL(9,6),
ADD COLUMN     "last_passenger_lng" DECIMAL(9,6),
ADD COLUMN     "last_passenger_location_at" TIMESTAMPTZ(6),
ADD COLUMN     "manual_fallback_used" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "paid_at" TIMESTAMPTZ(6),
ADD COLUMN     "passenger_dropoff_lat" DECIMAL(9,6),
ADD COLUMN     "passenger_dropoff_lng" DECIMAL(9,6),
ADD COLUMN     "passenger_dropoff_name" TEXT,
ADD COLUMN     "payment_released_at" TIMESTAMPTZ(6),
ADD COLUMN     "receipt_number" TEXT,
ADD COLUMN     "start_requested_at" TIMESTAMPTZ(6),
ADD COLUMN     "started_at" TIMESTAMPTZ(6),
ALTER COLUMN "payment_status" SET DEFAULT 'HELD';

-- AlterTable
ALTER TABLE "journeys" ADD COLUMN     "accepts_en_route_pickups" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "current_lat" DECIMAL(9,6),
ADD COLUMN     "current_lng" DECIMAL(9,6),
ADD COLUMN     "current_location_name" TEXT,
ADD COLUMN     "location_updated_at" TIMESTAMPTZ(6);

-- CreateTable
CREATE TABLE "driver_wallets" (
    "id" UUID NOT NULL,
    "driver_profile_id" UUID NOT NULL,
    "pending_balance_rwf" INTEGER NOT NULL DEFAULT 0,
    "available_balance_rwf" INTEGER NOT NULL DEFAULT 0,
    "total_earned_rwf" INTEGER NOT NULL DEFAULT 0,
    "total_withdrawn_rwf" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "driver_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_transactions" (
    "id" UUID NOT NULL,
    "wallet_id" UUID NOT NULL,
    "booking_id" UUID,
    "withdrawal_id" UUID,
    "type" "WalletTransactionType" NOT NULL,
    "amount_rwf" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "withdrawal_requests" (
    "id" UUID NOT NULL,
    "wallet_id" UUID NOT NULL,
    "gross_amount_rwf" INTEGER NOT NULL,
    "processing_fee_rwf" INTEGER NOT NULL,
    "ryder_commission_rwf" INTEGER NOT NULL,
    "net_payout_rwf" INTEGER NOT NULL,
    "payout_method" "PaymentMethod" NOT NULL DEFAULT 'MOMO',
    "payout_destination" TEXT NOT NULL,
    "status" "WithdrawalStatus" NOT NULL DEFAULT 'PENDING',
    "processed_by_id" UUID,
    "processed_at" TIMESTAMPTZ(6),
    "reference_code" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "withdrawal_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "driver_wallets_driver_profile_id_key" ON "driver_wallets"("driver_profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "wallet_transactions_idempotency_key_key" ON "wallet_transactions"("idempotency_key");

-- CreateIndex
CREATE INDEX "wallet_transactions_wallet_id_created_at_idx" ON "wallet_transactions"("wallet_id", "created_at");

-- CreateIndex
CREATE INDEX "withdrawal_requests_wallet_id_created_at_idx" ON "withdrawal_requests"("wallet_id", "created_at");

-- CreateIndex
CREATE INDEX "withdrawal_requests_status_created_at_idx" ON "withdrawal_requests"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_receipt_number_key" ON "bookings"("receipt_number");

-- CreateIndex
CREATE INDEX "bookings_status_auto_complete_at_idx" ON "bookings"("status", "auto_complete_at");

-- AddForeignKey
ALTER TABLE "driver_wallets" ADD CONSTRAINT "driver_wallets_driver_profile_id_fkey" FOREIGN KEY ("driver_profile_id") REFERENCES "driver_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "driver_wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_withdrawal_id_fkey" FOREIGN KEY ("withdrawal_id") REFERENCES "withdrawal_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "withdrawal_requests" ADD CONSTRAINT "withdrawal_requests_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "driver_wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "withdrawal_requests" ADD CONSTRAINT "withdrawal_requests_processed_by_id_fkey" FOREIGN KEY ("processed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
