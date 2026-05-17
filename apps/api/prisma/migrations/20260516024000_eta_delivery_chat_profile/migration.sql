-- AlterTable
ALTER TABLE "MenuItem" ADD COLUMN "approxPrepMinutes" INTEGER NOT NULL DEFAULT 15;

-- AlterTable
ALTER TABLE "User" ADD COLUMN "deliveryAddress" TEXT;
ALTER TABLE "User" ADD COLUMN "deliveryInstructions" TEXT;
