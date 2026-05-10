-- Make language, duration, and shortDescription nullable in Experience table
ALTER TABLE "Experience" ALTER COLUMN "language" DROP NOT NULL;
ALTER TABLE "Experience" ALTER COLUMN "duration" DROP NOT NULL;
ALTER TABLE "Experience" ALTER COLUMN "shortDescription" DROP NOT NULL;
