# Database Migrations - Manual Execution Guide

Due to PostgreSQL connection issues on this machine, please execute the migrations manually through the Supabase Dashboard.

## Quick Start

1. **Go to your Supabase Project:**
   - Open: https://supabase.com/dashboard/project/dectuaicxgifolpfpzwk

2. **Navigate to SQL Editor:**
   - Click "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Execute migrations in this order:**

---

## Migration 1: Create Extensions
**File:** `supabase/migrations/create_extensions.sql`

Execute this first - it enables required PostgreSQL extensions.

---

## Migration 2: Create Tables
**File:** `supabase/migrations/create_tables.sql`

Creates all core tables (profiles, conversations, tools, tracks, etc.).

---

## Migration 3: Functions & Triggers
**File:** `supabase/migrations/functions_and_triggers.sql`

Adds update triggers and helper functions.

---

## Migration 4: Policies & RLS
**File:** `supabase/migrations/policies_and_rls.sql`

Enables Row Level Security (RLS) - critical for data security.

---

## Migration 5: Storage Buckets
**File:** `supabase/migrations/buckets_setup_safe.sql`

Creates storage buckets for avatars, attachments, and content.

---

## Migration 6: Indexes
**File:** `supabase/migrations/indexes.sql`

Adds performance indexes - improves query speed.

---

## Migration 7: Profile Functions
**File:** `supabase/migrations/profile_progress_functions.sql`

Adds functions for user progression and streaks.

---

## Migration 8: User Notifications
**File:** `supabase/migrations/user_notifications.sql`

Creates notifications table and functions.

---

## Migration 9: Track Constraints
**File:** `supabase/migrations/user_tracks_constraints.sql`

Adds additional indexes for track progression.

---

## How to Execute Each Migration

1. In the SQL Editor, create a new query
2. Open the file from `supabase/migrations/`
3. Copy the **entire** contents
4. Paste into the SQL Editor
5. Click "Run" button
6. Check for any errors at the bottom
7. Move to the next migration

## Important Notes

- **Execute in order** - The order matters due to dependencies
- **Don't skip any** - Each migration builds on the previous ones
- **If you see errors** - Note the exact error message and we can troubleshoot
- **RLS policies** - The security policies in step 4 are crucial for the app to work correctly

## Troubleshooting

If you encounter errors:
1. Check that the previous migration completed successfully
2. Look at the error message - it will tell you what went wrong
3. Common issues:
   - Tables already exist (safe to ignore if using existing database)
   - Missing tables referenced by a migration (previous migration failed)
   - Permission errors (might need admin account)

---

## After All Migrations

Once all migrations complete successfully:
1. Your database schema is ready
2. The app can connect and use the database
3. RLS policies will protect user data
4. You can then seed test data if needed (optional)
