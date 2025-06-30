/*
  Warnings:

  - The `inclusions` column on the `ExperiencePackage` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "ExperiencePackage" DROP COLUMN "inclusions",
ADD COLUMN     "inclusions" TEXT[];

-- AlterTable
ALTER TABLE "Location" ADD COLUMN     "description" TEXT;

-- AlterTable
ALTER TABLE "Media" ADD COLUMN     "countryId" TEXT,
ADD COLUMN     "locationId" TEXT;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;
