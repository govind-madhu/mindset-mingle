/*
  Warnings:

  - Added the required column `description` to the `ExperiencePackage` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Experience" ADD COLUMN     "requirements" TEXT[];

-- AlterTable
ALTER TABLE "ExperiencePackage" ADD COLUMN     "description" TEXT NOT NULL,
ADD COLUMN     "highlights" TEXT[];

-- AlterTable
ALTER TABLE "_CountryUserAccess" ADD CONSTRAINT "_CountryUserAccess_AB_pkey" PRIMARY KEY ("A", "B");

-- DropIndex
DROP INDEX "_CountryUserAccess_AB_unique";
