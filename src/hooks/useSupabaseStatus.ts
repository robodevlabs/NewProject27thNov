import { useMemo } from 'react';
import { isSupabaseConfigured } from '@/lib/config/env';

export interface SupabaseStatus {
  configured: boolean;
}

/**
 * Reports whether public Supabase environment variables are configured.
 */
export function useSupabaseStatus(): SupabaseStatus {
  return useMemo(
    () => ({
      configured: isSupabaseConfigured(),
    }),
    []
  );
}
