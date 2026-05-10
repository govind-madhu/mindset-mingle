const { PrismaClient } = require('@prisma/client');

async function runThumbnailMigration() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.NETLIFY_DATABASE_URL_UNPOOLED,
      },
    },
  });

  try {
    console.log('========================================');
    console.log('Running THUMBNAIL MediaType Migration');
    console.log('========================================\n');

    // Step 1: Add THUMBNAIL to MediaType enum
    console.log('[1/2] Adding THUMBNAIL type to MediaType enum...');
    try {
      await prisma.$executeRawUnsafe(`
        ALTER TYPE "MediaType" ADD VALUE IF NOT EXISTS 'THUMBNAIL';
      `);
      console.log('✓ THUMBNAIL type added successfully\n');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('⚠ THUMBNAIL type already exists, skipping\n');
      } else {
        throw err;
      }
    }

    // Step 2: Verify the change
    console.log('[2/2] Verifying MediaType enum...');
    const result = await prisma.$queryRaw`
      SELECT enum_range(NULL::"MediaType");
    `;
    console.log('✓ Current MediaType values:', result[0].enum_range);
    console.log('  Expected: {IMAGE,VIDEO,THUMBNAIL}\n');

    // Step 3: Show current media type distribution
    console.log('Checking current media type distribution...');
    const distribution = await prisma.$queryRaw`
      SELECT type, COUNT(*) as count
      FROM "Media"
      GROUP BY type;
    `;
    console.log('Current Media types:');
    distribution.forEach(row => {
      console.log(`  ${row.type}: ${row.count} records`);
    });

    console.log('\n========================================');
    console.log('✓ Migration Complete!');
    console.log('========================================\n');
    console.log('Next steps:');
    console.log('1. Run: npx prisma generate');
    console.log('2. Restart your development server');
    console.log('3. New thumbnails will be saved with type="THUMBNAIL"');
    console.log('4. Existing gallery images remain as type="IMAGE"\n');

  } catch (error) {
    console.error('\n✗ Migration failed:', error.message);
    console.error('\nFull error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runThumbnailMigration();
