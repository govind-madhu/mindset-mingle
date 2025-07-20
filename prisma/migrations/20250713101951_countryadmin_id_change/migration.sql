-- DropForeignKey
ALTER TABLE "Country" DROP CONSTRAINT "Country_countryHeadId_fkey";

-- AlterTable
ALTER TABLE "Country" ALTER COLUMN "countryHeadId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Country" ADD CONSTRAINT "Country_countryHeadId_fkey" FOREIGN KEY ("countryHeadId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
