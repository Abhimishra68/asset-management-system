import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import 'dotenv/config';

async function main() {
  const prisma = new PrismaClient();
  const sqlPath = path.join(__dirname, 'custom.sql');
  let sql = fs.readFileSync(sqlPath, 'utf8');
  
  // Strip SQL comments
  sql = sql.replace(/--.*$/gm, '');

  // Split SQL by semicolon
  const queries = sql
    .split(';')
    .map(q => q.trim())
    .filter(q => q.length > 0);

  console.log(`Executing ${queries.length} custom SQL queries on Neon...`);
  
  for (const query of queries) {
    try {
      console.log(`Executing: ${query}`);
      await prisma.$executeRawUnsafe(query);
      console.log('Query succeeded.');
    } catch (e: any) {
      console.warn(`WARNING/ERROR executing query:`, e.message);
    }
  }

  await prisma.$disconnect();
}

main().catch(err => {
  console.error('Failed to run custom SQL queries:', err);
});
