/*
  Warnings:

  - The `eventId` column on the `Booking` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `Event` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `Event` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `experienceDate` on the `Experience` table. All the data in the column will be lost.
  - You are about to drop the column `notIncluded` on the `Experience` table. All the data in the column will be lost.
  - The `category` column on the `Experience` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `eventId` column on the `Media` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `eventId` column on the `Review` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "public"."PaymentMethod" AS ENUM ('FULL', 'ADVANCE', 'BOTH');

-- DropForeignKey
ALTER TABLE "public"."Booking" DROP CONSTRAINT "Booking_eventId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Location" DROP CONSTRAINT "Location_locationHeadId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Media" DROP CONSTRAINT "Media_eventId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Review" DROP CONSTRAINT "Review_eventId_fkey";

-- AlterTable
ALTER TABLE "public"."Booking" ADD COLUMN     "razorpayOrderId" TEXT,
DROP COLUMN "eventId",
ADD COLUMN     "eventId" INTEGER;

-- AlterTable
ALTER TABLE "public"."Event" DROP CONSTRAINT "_temp_Event_pkey",
ADD COLUMN     "ageLimit" INTEGER,
ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "dateRanges" JSONB,
ADD COLUMN     "duration" TEXT,
ADD COLUMN     "includes" TEXT[],
ADD COLUMN     "locationLink" TEXT[],
ADD COLUMN     "paymentMethod" "public"."PaymentMethod" NOT NULL DEFAULT 'BOTH',
ADD COLUMN     "thumbnailUrl" TEXT,
ADD COLUMN     "updatedById" TEXT,
ADD COLUMN     "venue" TEXT,
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
ADD CONSTRAINT "_temp_Event_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "public"."Experience" DROP COLUMN "experienceDate",
DROP COLUMN "notIncluded",
ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "paymentMethod" "public"."PaymentMethod" NOT NULL DEFAULT 'BOTH',
ADD COLUMN     "updatedById" TEXT,
DROP COLUMN "category",
ADD COLUMN     "category" TEXT[];

-- AlterTable
ALTER TABLE "public"."Location" ALTER COLUMN "locationHeadId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "public"."Media" DROP COLUMN "eventId",
ADD COLUMN     "eventId" INTEGER;

-- AlterTable
ALTER TABLE "public"."Payment" ADD COLUMN     "razorpayOrderId" TEXT,
ADD COLUMN     "razorpayPaymentId" TEXT;

-- AlterTable
ALTER TABLE "public"."Review" DROP COLUMN "eventId",
ADD COLUMN     "eventId" INTEGER;

-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "locationCountryId" TEXT,
ADD COLUMN     "locationIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "updatedById" TEXT;

-- CreateTable
CREATE TABLE "public"."PasswordResetToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_token_key" ON "public"."PasswordResetToken"("token");

-- CreateIndex
CREATE INDEX "PasswordResetToken_userId_idx" ON "public"."PasswordResetToken"("userId");

-- AddForeignKey
ALTER TABLE "public"."User" ADD CONSTRAINT "User_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."User" ADD CONSTRAINT "User_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Location" ADD CONSTRAINT "Location_locationHeadId_fkey" FOREIGN KEY ("locationHeadId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Experience" ADD CONSTRAINT "Experience_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Experience" ADD CONSTRAINT "Experience_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Event" ADD CONSTRAINT "Event_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Event" ADD CONSTRAINT "Event_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Booking" ADD CONSTRAINT "Booking_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Media" ADD CONSTRAINT "Media_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Review" ADD CONSTRAINT "Review_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
