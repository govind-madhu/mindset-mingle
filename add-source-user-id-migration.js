const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Adding sourceUserId column to Commission table...');
    
    await prisma.$executeRaw`
      ALTER TABLE "Commission" 
      ADD COLUMN IF NOT EXISTS "sourceUserId" TEXT;
    `;
    
    console.log('✅ Successfully added sourceUserId column to Commission table');
  } catch (error) {
    console.error('❌ Error adding sourceUserId column:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .then(() => {
    console.log('Migration completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });
