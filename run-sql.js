const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

async function runSQL() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.NETLIFY_DATABASE_URL_UNPOOLED,
      },
    },
  });

  try {
    const sqlFile = path.join(__dirname, 'PRODUCTION_DB_FIX.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');
    
    // Remove comments and split by semicolon more intelligently
    const lines = sql.split('\n');
    const cleanedLines = lines
      .filter(line => !line.trim().startsWith('--'))
      .filter(line => line.trim().length > 0);
    
    const cleanedSQL = cleanedLines.join('\n');
    
    // Split by semicolon but keep multiline statements together
    const statements = cleanedSQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s && !s.toUpperCase().startsWith('SELECT'));
    
    console.log(`Executing ${statements.length} SQL statements...`);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement) {
        console.log(`\n[${i+1}/${statements.length}] Executing:`, statement.substring(0, 100) + '...');
        try {
          await prisma.$executeRawUnsafe(statement);
          console.log('✓ Executed successfully');
        } catch (err) {
          if (err.message.includes('already exists') || err.message.includes('duplicate')) {
            console.log('⚠ Already exists, skipping');
          } else {
            console.error('✗ Error:', err.message);
          }
        }
      }
    }
    
    console.log('\n✓ SQL execution complete!');
    
    // Verify table exists
    const result = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'PendingOrder'
    `;
    
    if (result.length > 0) {
      console.log('✓ PendingOrder table verified!');
    } else {
      console.log('✗ PendingOrder table not found');
    }
    
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runSQL();
