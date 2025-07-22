/*
  Warnings:

  - The `requirements` column on the `Experience` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `includes` column on the `Experience` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "Experience" DROP COLUMN "requirements",
ADD COLUMN     "requirements" JSONB NOT NULL DEFAULT '[]',
DROP COLUMN "includes",
ADD COLUMN     "includes" JSONB NOT NULL DEFAULT '[]';
