import { Client } from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

async function run() {
  const connectionString = process.env.DATABASE_URL;
  console.log('[Supabase Migration] Connecting to Supabase database...');
  console.log('[Supabase Migration] Host info:', connectionString ? connectionString.replace(/:[^:@]+@/, ':****@') : 'None');

  // Supabase connections require SSL
  const client = new Client({
    connectionString,
    ssl: {
      rejectUnauthorized: false
    }
  });

  try {
    await client.connect();
    console.log('[Supabase Migration] Connected successfully to Supabase PostgreSQL!');

    const sqlPath = path.resolve(process.cwd(), 'supabase_schema.sql');
    console.log(`[Supabase Migration] Reading SQL schema from ${sqlPath}...`);
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('[Supabase Migration] Executing schema script...');
    await client.query(sql);
    console.log('[Supabase Migration] Schema script executed successfully!');

    // Query all created tables in public schema
    const tablesRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    console.log('\n[Supabase Migration] Tables verified in public schema:');
    for (const row of tablesRes.rows) {
      // Get count
      try {
        const countRes = await client.query(`SELECT COUNT(*) as cnt FROM "${row.table_name}";`);
        console.log(` - ${row.table_name}: ${countRes.rows[0].cnt} rows`);
      } catch (e: any) {
        console.log(` - ${row.table_name}: (count error: ${e.message})`);
      }
    }

    console.log('\n[Supabase Migration] Migration and verification completed successfully!');
    await client.end();
    process.exit(0);
  } catch (err: any) {
    console.error('[Supabase Migration] Error:', err.message || err);
    if (err.stack) console.error(err.stack);
    await client.end().catch(() => {});
    process.exit(1);
  }
}

run();
