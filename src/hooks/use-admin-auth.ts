/**
 * use-admin-auth.ts
 * React hook for admin authentication state.
 * Syncs with Supabase Auth and verifies the user is an active admin.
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

export interface AdminAuthState {
  session: Session | null;
  adminProfile: AdminProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

export function useAdminAuth(): AdminAuthState {
  const [session, setSession] = React.useState<Session | null>(null);
  const [adminProfile, setAdminProfile] = React.useState<AdminProfile | null>(null);
  const [loading, setLoading] = React.useState(true);

  // Resolve admin profile when session changes
  const resolveProfile = React.useCallback(async (s: Session | null) => {
    if (!s) {
      setAdminProfile(null);
      return;
    }
    const profile = await getCurrentAdminProfile();
    if (!profile) {
      // Authenticated in Supabase but not an active admin → sign out
      await serviceSignOut();
      setSession(null);
      setAdminProfile(null);
      if (typeof window !== 'undefined') {
        window.location.href = ADMIN_ROUTES.signIn;
      }
      return;
    }
    setAdminProfile(profile);
  }, []);

  React.useEffect(() => {
    // Load initial session
    let mounted = true;
    getSession().then(async (s) => {
      if (!mounted) return;
      setSession(s);
      await resolveProfile(s);
      setLoading(false);
    });

    // Subscribe to auth state changes
    const { data: listener } = onAuthStateChange((_event, s) => {
      setSession(s);
      resolveProfile(s).then(() => setLoading(false));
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
        await serviceSignOut();
        setSession(null);
        setAdminProfile(null);
        setLoading(false);
        return 'Your account does not have admin privileges.';
      }
      setAdminProfile(profile);
      setLoading(false);
      return null;
    },
    []
  );

  const signOut = React.useCallback(async (): Promise<void> => {
    await serviceSignOut();
    setSession(null);
    setAdminProfile(null);
    if (typeof window !== 'undefined') {
      window.location.href = ADMIN_ROUTES.signIn;
    }
  }, []);

  return { session, adminProfile, loading, signIn, signOut };
}
