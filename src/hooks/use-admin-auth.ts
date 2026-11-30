/**
 * use-admin-auth.ts
 * React hook for admin authentication state.
 * Syncs with Supabase Auth, caches the verified admin profile in sessionStorage
 * to eliminate redundant RPC round-trips across admin page switches.
 */
import * as React from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  getSession,
  signIn as serviceSignIn,
  signOut as serviceSignOut,
  onAuthStateChange,
  getCurrentAdminProfile,
} from '@/services/admin.service';
import type { AdminProfile } from '@/types/genealogy';
import { ADMIN_ROUTES } from '@/constants/routes';

const CACHE_KEY = 'banshawali_admin_profile_v1';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface CachedAdmin {
  userId: string;
  profile: AdminProfile;
  cachedAt: number;
}

function readCachedAdmin(): CachedAdmin | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedAdmin;
    if (!parsed?.userId || !parsed?.profile || !parsed?.cachedAt) return null;
    if (Date.now() - parsed.cachedAt > CACHE_TTL_MS) {
      window.sessionStorage.removeItem(CACHE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedAdmin(userId: string, profile: AdminProfile): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: CachedAdmin = { userId, profile, cachedAt: Date.now() };
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

function clearCachedAdmin(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(CACHE_KEY);
  } catch {
    // Ignore
  }
}

export interface AdminAuthState {
  session: Session | null;
  adminProfile: AdminProfile | null;
  hasCachedAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

export function useAdminAuth(): AdminAuthState {
  const initialCache = React.useMemo(() => readCachedAdmin(), []);
  const [session, setSession] = React.useState<Session | null>(null);
  const [adminProfile, setAdminProfile] = React.useState<AdminProfile | null>(
    initialCache?.profile ?? null
  );
  const [hasCachedAdmin, setHasCachedAdmin] = React.useState<boolean>(
    Boolean(initialCache)
  );
  const [loading, setLoading] = React.useState(true);

  const resolveProfile = React.useCallback(async (s: Session | null) => {
    if (!s) {
      clearCachedAdmin();
      setAdminProfile(null);
      setHasCachedAdmin(false);
      return;
    }

    const cached = readCachedAdmin();
    if (cached && cached.userId === s.user.id) {
      setAdminProfile(cached.profile);
      setHasCachedAdmin(true);
      return;
    }

    const profile = await getCurrentAdminProfile();
    if (!profile) {
      clearCachedAdmin();
      await serviceSignOut();
      setSession(null);
      setAdminProfile(null);
      setHasCachedAdmin(false);
      if (typeof window !== 'undefined') {
        window.location.href = ADMIN_ROUTES.signIn;
      }
      return;
    }

    writeCachedAdmin(s.user.id, profile);
    setAdminProfile(profile);
    setHasCachedAdmin(true);
  }, []);

  React.useEffect(() => {
    let mounted = true;
    getSession().then(async (s) => {
      if (!mounted) return;
      setSession(s);
      await resolveProfile(s);
      if (mounted) setLoading(false);
    });

    const { data: listener } = onAuthStateChange((event, s) => {
      if (event === 'SIGNED_OUT') {
        clearCachedAdmin();
        setHasCachedAdmin(false);
      }
      setSession(s);
      resolveProfile(s).then(() => {
        if (mounted) setLoading(false);
      });
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [resolveProfile]);

  const signIn = React.useCallback(
    async (email: string, password: string): Promise<string | null> => {
      setLoading(true);
      const { session: s, error } = await serviceSignIn(email, password);
      if (error || !s) {
        setLoading(false);
        return error ?? 'Sign in failed.';
      }
      setSession(s);
      const profile = await getCurrentAdminProfile();
      if (!profile) {
        clearCachedAdmin();
        await serviceSignOut();
        setSession(null);
        setAdminProfile(null);
        setHasCachedAdmin(false);
        setLoading(false);
        return 'Your account does not have admin privileges.';
      }
      writeCachedAdmin(s.user.id, profile);
      setAdminProfile(profile);
      setHasCachedAdmin(true);
      setLoading(false);
      return null;
    },
    []
  );

  const signOut = React.useCallback(async (): Promise<void> => {
    clearCachedAdmin();
    await serviceSignOut();
    setSession(null);
    setAdminProfile(null);
    setHasCachedAdmin(false);
    if (typeof window !== 'undefined') {
      window.location.href = ADMIN_ROUTES.signIn;
    }
  }, []);

  return { session, adminProfile, hasCachedAdmin, loading, signIn, signOut };
}
