const fs = require('fs');
const path = require('path');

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

console.log('\n========== DATABASE MIGRATIONS - Manual Execution ==========\n');
console.log('To execute these migrations manually:\n');
console.log('1. Go to: https://supabase.com/dashboard/project/dectuaicxgifolpfpzwk');
console.log('2. Click "SQL Editor" → "New Query"');
console.log('3. Execute migrations in order (below):\n');

migrations.forEach((migrationPath, index) => {
  const fileName = path.basename(migrationPath);
  const sqlContent = fs.readFileSync(migrationPath, 'utf-8');
  const lineCount = sqlContent.split('\n').length;

  console.log(`\n${'═'.repeat(70)}`);
  console.log(`[${index + 1}/${migrations.length}] ${fileName} (${lineCount} lines)`);
  console.log(`${'═'.repeat(70)}\n`);
  console.log(sqlContent);
  console.log('\n→ Copy the above SQL and paste it into Supabase SQL Editor');
  console.log('→ Click "Run" button');
  console.log('→ Wait for success message, then move to next migration\n');
});

console.log('\n✅ All migrations have been displayed above!\n');
