/*
  Warnings:

  - Added the required column `commissionAmount` to the `Commission` table without a default value. This is not possible if the table is not empty.
  - Added the required column `status` to the `Commission` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Commission" ADD COLUMN     "commissionAmount" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "payoutDate" TIMESTAMP(3),
ADD COLUMN     "status" TEXT NOT NULL;
