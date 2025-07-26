const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function migratePasswords() {
  try {
    console.log('🔐 Starting password migration...');

    // Get all users
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        passwordHash: true,
      },
    });

    console.log(`📊 Found ${users.length} users to check`);

    let migratedCount = 0;
    const saltRounds = 12;

    for (const user of users) {
      // Check if password is already hashed (bcrypt hashes start with $2a$, $2b$, or $2y$)
      const isAlreadyHashed = user.passwordHash.startsWith('$2a$') || 
                             user.passwordHash.startsWith('$2b$') || 
                             user.passwordHash.startsWith('$2y$');

      if (!isAlreadyHashed) {
        console.log(`🔄 Migrating password for user: ${user.email}`);
        
        // Hash the plain text password
        const hashedPassword = await bcrypt.hash(user.passwordHash, saltRounds);
        
        // Update the user with hashed password
        await prisma.user.update({
          where: { id: user.id },
          data: { passwordHash: hashedPassword },
        });
        
        migratedCount++;
        console.log(`✅ Migrated password for: ${user.email}`);
      } else {
        console.log(`✅ Password already hashed for: ${user.email}`);
      }
    }

    console.log(`🎉 Migration complete! Migrated ${migratedCount} passwords.`);
    
    if (migratedCount === 0) {
      console.log('ℹ️  All passwords were already hashed.');
    }

  } catch (error) {
    console.error('❌ Migration failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the migration
migratePasswords(); 