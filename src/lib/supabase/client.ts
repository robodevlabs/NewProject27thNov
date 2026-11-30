import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getPublicEnv } from '@/lib/config/env';
import type { Database } from '@/types/database';

let browserClient: SupabaseClient<Database> | null = null;

/**
 * Returns the singleton Supabase client configured with the public publishable key.
 * Row Level Security (RLS) enforces all read/write permissions on the database.
 */
export function getSupabaseClient(): SupabaseClient<Database> {
  if (browserClient) {
    return browserClient;
  }

  const { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY } = getPublicEnv();

  browserClient = createClient<Database>(
    PUBLIC_SUPABASE_URL,
    PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    }
  );

  return browserClient;
}
