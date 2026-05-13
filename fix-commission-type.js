const { PrismaClient } = require('@prisma/client');

async function fixCommissionType() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.NETLIFY_DATABASE_URL_UNPOOLED,
      },
    },
  });

  try {
    console.log('Changing commissionPercentage from DOUBLE PRECISION to DECIMAL(5,2)...');
    
    await prisma.$executeRawUnsafe(
      'ALTER TABLE "public"."User" ALTER COLUMN "commissionPercentage" TYPE DECIMAL(5,2);'
    );
    
    console.log('✓ Successfully changed column type to DECIMAL(5,2)');
    console.log('✓ Commission percentages will now be stored with exact precision');
    
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

fixCommissionType();
