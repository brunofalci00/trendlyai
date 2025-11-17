const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
const dns = require('dns').promises;

const PROJECT_ID = 'dectuaicxgifolpfpzwk';
const POSTGRES_PASSWORD = 'Trendly2025@';
const HOST = `db.${PROJECT_ID}.supabase.co`;

// Create client with connection string for more reliable connection
const connectionString = `postgresql://postgres:${encodeURIComponent(POSTGRES_PASSWORD)}@${HOST}:5432/postgres?sslmode=require`;

const client = new Client({
  connectionString: connectionString,
});

const migrations = [
  'supabase/migrations/create_extensions.sql',
  'supabase/migrations/create_tables.sql',
  'supabase/migrations/functions_and_triggers.sql',
  'supabase/migrations/policies_and_rls.sql',
  'supabase/migrations/buckets_setup_safe.sql',
  'supabase/migrations/indexes.sql',
  'supabase/migrations/profile_progress_functions.sql',
  'supabase/migrations/user_notifications.sql',
  'supabase/migrations/user_tracks_constraints.sql',
];

async function runMigrations() {
  try {
    console.log('🚀 Starting database migrations...\n');
    console.log('📍 Connecting to Supabase PostgreSQL...');

    await client.connect();
    console.log('✅ Connected successfully!\n');

    for (let i = 0; i < migrations.length; i++) {
      const migrationPath = migrations[i];
      const fileName = path.basename(migrationPath);

      console.log(`[${i + 1}/${migrations.length}] Executing ${fileName}...`);

      try {
        const sqlContent = fs.readFileSync(migrationPath, 'utf-8');

        // Execute the SQL
        await client.query(sqlContent);
        console.log(`  ✅ Completed successfully\n`);
      } catch (err) {
        console.error(`  ❌ Error: ${err.message}\n`);
        // Continue with next migration instead of stopping
      }
    }

    console.log('✨ All migrations completed!');
  } catch (error) {
    console.error('Fatal error:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

runMigrations();
