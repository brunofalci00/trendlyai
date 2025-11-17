const fs = require('fs');
const path = require('path');
const https = require('https');

const PROJECT_ID = 'dectuaicxgifolpfpzwk';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRlY3R1YWljeGdpZm9scGZwendrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMzOTMyODMsImV4cCI6MjA3ODk2OTI4M30.f92VjI30MncRwahNWV3VyCDkXt64bY9ikeodysTVEXc';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRlY3R1YWljeGdpZm9scGZwendrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MzM5MzI4MywiZXhwIjoyMDc4OTY5MjgzfQ.Hs50AAR2cxGktHRHCXvzw_IBNFFd2LD9hzA0YcR5xPo';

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

async function executeSql(sql) {
  return new Promise((resolve, reject) => {
    const url = `https://${PROJECT_ID}.supabase.co/rest/v1/rpc/exec_sql`;

    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        'apikey': SERVICE_ROLE_KEY,
      },
    };

    const req = https.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(data);
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.write(JSON.stringify({ sql }));
    req.end();
  });
}

async function runMigrations() {
  try {
    console.log('🚀 Starting database migrations via REST API...\n');

    for (let i = 0; i < migrations.length; i++) {
      const migrationPath = migrations[i];
      const fileName = path.basename(migrationPath);

      console.log(`[${i + 1}/${migrations.length}] Executing ${fileName}...`);

      try {
        const sqlContent = fs.readFileSync(migrationPath, 'utf-8');
        await executeSql(sqlContent);
        console.log(`  ✅ Completed successfully\n`);
      } catch (err) {
        // Check if it's an RPC function not found error - this is expected on first run
        if (err.message.includes('exec_sql') || err.message.includes('function')) {
          console.log(`  ⚠️  Note: exec_sql RPC function not yet available`);
          console.log(`  📌 Please execute migrations manually via Supabase Dashboard:\n`);
          console.log(`     1. Go to https://supabase.com/dashboard/project/${PROJECT_ID}`);
          console.log(`     2. Click "SQL Editor" in the left menu`);
          console.log(`     3. Create a new query and paste the contents of:`);
          console.log(`        - ${migrationPath}\n`);
          break;
        } else {
          console.error(`  ❌ Error: ${err.message}\n`);
        }
      }
    }

    console.log('✨ Migration process completed!');
  } catch (error) {
    console.error('Fatal error:', error.message);
    process.exit(1);
  }
}

runMigrations();
