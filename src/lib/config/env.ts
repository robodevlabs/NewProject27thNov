import { z } from 'zod';

const publicEnvSchema = z.object({
  PUBLIC_SUPABASE_URL: z.url('PUBLIC_SUPABASE_URL must be a valid URL'),
  PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(1, 'PUBLIC_SUPABASE_PUBLISHABLE_KEY is required'),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

// Public Supabase fallback values (safe for browser exposure; RLS enforces all permissions).
// Deployment platforms can still override these via PUBLIC_SUPABASE_* environment variables.
const FALLBACK_SUPABASE_URL = 'https://khmpwbonosxjxawwcbbj.supabase.co';
const FALLBACK_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_3VCqKgWgzRAiNh_YSzWh7w_9Az43R9H';

function readRawPublicEnv(): Record<string, string | undefined> {
  return {
    PUBLIC_SUPABASE_URL:
      import.meta.env.PUBLIC_SUPABASE_URL || FALLBACK_SUPABASE_URL,
    PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      FALLBACK_SUPABASE_PUBLISHABLE_KEY,
  };
}

/**
 * Returns true when public Supabase environment variables are present and valid.
 * Safe to call during static rendering before credentials are configured.
 */
export function isSupabaseConfigured(): boolean {
  return publicEnvSchema.safeParse(readRawPublicEnv()).success;
}

/**
 * Validates and returns public Supabase environment variables.
 * Throws a descriptive error if required variables are missing or invalid.
 */
export function getPublicEnv(): PublicEnv {
  const parsed = publicEnvSchema.safeParse(readRawPublicEnv());

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid Supabase public environment configuration: ${issues}`);
  }

  return parsed.data;
}
