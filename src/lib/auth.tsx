import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { env } from './env';
import { ANTI_CSRF_HEADER, AuthError, isProxyUnavailable, postAuth } from './authApi';
import { getSupabase, isSupabaseConfigured } from './supabase';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  provider: 'email' | 'google' | 'github';
}

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';
/** `supabase` = real backend; `demo` = local-only, clearly labelled. */
export type AuthMode = 'supabase' | 'demo';

export interface SignUpResult {
  /** Supabase projects with email confirmation enabled return "confirm your email". */
  needsEmailVerification: boolean;
}

/** Social providers we expose. Each must also be enabled in the Supabase project. */
export type OAuthProvider = 'google' | 'github';

interface AuthContextValue {
  mode: AuthMode;
  status: AuthStatus;
  user: AuthUser | null;
  signUp: (email: string, password: string, fullName: string) => Promise<SignUpResult>;
  signIn: (email: string, password: string, remember?: boolean) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithGitHub: () => Promise<void>;
  /** Passwordless: email the user a one-time sign-in link. */
  sendMagicLink: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Revoke every session for this account across all devices. */
  signOutEverywhere: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  updateProfile: (patch: { fullName?: string }) => Promise<void>;
  deleteAccount: () => Promise<void>;
  /** Bearer token for our own API: a Supabase JWT, or a `demo.<id>` token. */
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** The subset of a Supabase session the auth proxy returns. */
interface TokenPair {
  access_token: string;
  refresh_token: string;
}

const DEMO_KEY = 't3.auth.demo';

function mapSupabaseUser(user: User): AuthUser {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const rawProvider = user.app_metadata?.provider;
  const provider: AuthUser['provider'] =
    rawProvider === 'google' ? 'google' : rawProvider === 'github' ? 'github' : 'email';
  return {
    id: user.id,
    email: user.email ?? '',
    fullName: (meta.full_name as string) || (meta.name as string) || null,
    avatarUrl: (meta.avatar_url as string) || null,
    emailVerified: Boolean(user.email_confirmed_at),
    provider,
  };
}

function readDemoUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed?.id ? parsed : null;
  } catch {
    return null;
  }
}

function writeDemoUser(user: AuthUser | null) {
  try {
    if (user) localStorage.setItem(DEMO_KEY, JSON.stringify(user));
    else localStorage.removeItem(DEMO_KEY);
  } catch {
    /* storage unavailable — demo session simply does not persist */
  }
}

/** Deterministic, non-cryptographic id for the demo session only. */
function demoId(email: string): string {
  let h = 0;
  for (let i = 0; i < email.length; i += 1) h = (Math.imul(31, h) + email.charCodeAt(i)) | 0;
  return `demo-${(h >>> 0).toString(16)}`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const mode: AuthMode = isSupabaseConfigured() ? 'supabase' : 'demo';
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  // "Remember me" is honoured in demo mode by not persisting to localStorage.
  const [persistKey, setPersistKey] = useState(true);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setUser(readDemoUser());
      setStatus(readDemoUser() ? 'authenticated' : 'unauthenticated');
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      if (!active) return;
      setUser(data.session ? mapSupabaseUser(data.session.user) : null);
      setStatus(data.session ? 'authenticated' : 'unauthenticated');
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session ? mapSupabaseUser(session.user) : null);
      setStatus(session ? 'authenticated' : 'unauthenticated');
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const requireSupabase = useCallback(() => {
    const supabase = getSupabase();
    if (!supabase) throw new Error('Supabase is not configured');
    return supabase;
  }, []);

  /**
   * Shared OAuth entry point. Google and GitHub are redirect-based, so they stay
   * client-side (Supabase enforces its own limits); only the password flows are
   * proxied through our rate-limited API.
   */
  const signInWithOAuth = useCallback(
    async (provider: OAuthProvider) => {
      if (mode === 'demo') {
        // No Supabase project is configured, so a real OAuth round-trip is
        // impossible. Refuse honestly instead of fabricating a fake account.
        const name = provider === 'github' ? 'GitHub' : 'Google';
        throw new Error(`${name} sign-in requires Supabase to be configured. Use email and password instead.`);
      }
      const { error } = await requireSupabase().auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${env.appUrl}/dashboard` },
      });
      if (error) throw error;
    },
    [mode, requireSupabase],
  );

  const value = useMemo<AuthContextValue>(() => {
    const ctx: AuthContextValue = {
      mode,
      status,
      user,
      async signUp(email, password, fullName) {
        if (mode === 'demo') {
          const next: AuthUser = { id: demoId(email), email, fullName: fullName || null, avatarUrl: null, emailVerified: false, provider: 'email' };
          if (persistKey) writeDemoUser(next);
          setUser(next);
          setStatus('authenticated');
          return { needsEmailVerification: true };
        }
        const supabase = requireSupabase();
        try {
          // Preferred path: our own API, which rate-limits by IP and locks out
          // repeated failures per account before forwarding to Supabase.
          const res = await postAuth<{ session: TokenPair | null; needsEmailVerification?: boolean }>(
            '/api/auth/signup',
            { email, password, fullName },
          );
          if (res.session) {
            const { error } = await supabase.auth.setSession(res.session);
            if (error) throw error;
          }
          return { needsEmailVerification: res.needsEmailVerification ?? !res.session };
        } catch (err) {
          if (!isProxyUnavailable(err)) throw err;
          // Fallback so sign-up still works on a deployment without the proxy.
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName }, emailRedirectTo: `${env.appUrl}/verify-email` },
          });
          if (error) throw error;
          return { needsEmailVerification: !data.session };
        }
      },
      async signIn(email, password, remember = true) {
        setPersistKey(remember);
        if (mode === 'demo') {
          const next: AuthUser = { id: demoId(email), email, fullName: null, avatarUrl: null, emailVerified: true, provider: 'email' };
          if (remember) writeDemoUser(next);
          setUser(next);
          setStatus('authenticated');
          return;
        }
        const supabase = requireSupabase();
        try {
          const { session } = await postAuth<{ session: TokenPair | null }>('/api/auth/signin', {
            email,
            password,
          });
          if (!session) throw new AuthError('Sign-in failed. Please try again.', 'NO_SESSION');
          const { error } = await supabase.auth.setSession(session);
          if (error) throw error;
        } catch (err) {
          if (!isProxyUnavailable(err)) throw err;
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
        }
      },
      async signInWithGoogle() {
        return signInWithOAuth('google');
      },
      async signInWithGitHub() {
        return signInWithOAuth('github');
      },
      async sendMagicLink(email) {
        if (mode === 'demo') {
          throw new Error('Email sign-in links require Supabase to be configured. Use email and password instead.');
        }
        const supabase = requireSupabase();
        try {
          await postAuth('/api/auth/magic-link', { email });
        } catch (err) {
          if (!isProxyUnavailable(err)) throw err;
          const { error } = await supabase.auth.signInWithOtp({
            email,
            options: { emailRedirectTo: `${env.appUrl}/dashboard` },
          });
          if (error) throw error;
        }
      },
      async signOut() {
        if (mode === 'demo') {
          writeDemoUser(null);
          setUser(null);
          setStatus('unauthenticated');
          return;
        }
        const { error } = await requireSupabase().auth.signOut();
        if (error) throw error;
      },
      async signOutEverywhere() {
        if (mode === 'demo') {
          writeDemoUser(null);
          setUser(null);
          setStatus('unauthenticated');
          return;
        }
        // `global` revokes refresh tokens on every device, not just this one.
        const { error } = await requireSupabase().auth.signOut({ scope: 'global' });
        if (error) throw error;
      },
      async sendPasswordReset(email) {
        if (mode === 'demo') return;
        const { error } = await requireSupabase().auth.resetPasswordForEmail(email, {
          redirectTo: `${env.appUrl}/reset-password`,
        });
        if (error) throw error;
      },
      async updatePassword(password) {
        if (mode === 'demo') return;
        const { error } = await requireSupabase().auth.updateUser({ password });
        if (error) throw error;
      },
      async resendVerification(email) {
        if (mode === 'demo') return;
        const { error } = await requireSupabase().auth.resend({
          type: 'signup',
          email,
          options: { emailRedirectTo: `${env.appUrl}/verify-email` },
        });
        if (error) throw error;
      },
      async updateProfile(patch) {
        if (mode === 'demo') {
          setUser((prev) => {
            const next = prev ? { ...prev, fullName: patch.fullName ?? prev.fullName } : prev;
            writeDemoUser(next);
            return next;
          });
          return;
        }
        const { error } = await requireSupabase().auth.updateUser({ data: { full_name: patch.fullName } });
        if (error) throw error;
      },
      async deleteAccount() {
        if (mode === 'demo') {
          writeDemoUser(null);
          setUser(null);
          setStatus('unauthenticated');
          return;
        }
        // Deleting a user requires the service-role key, so it is performed
        // server-side. The API removes the profile (cascading the AWS row) and
        // then the auth user.
        const token = await ctx.getAccessToken();
        let res: Response;
        try {
          res = await fetch(`${env.apiBaseUrl}/api/account`, {
            method: 'DELETE',
            headers: {
              // The API rejects state-changing calls without this anti-CSRF
              // header (403 CSRF_BLOCKED), so it must be sent here too.
              'X-Requested-With': ANTI_CSRF_HEADER,
              Authorization: `Bearer ${token ?? ''}`,
            },
          });
        } catch {
          throw new Error('Could not reach the account service. Check your connection and try again.');
        }
        if (!res.ok) {
          const payload = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
          throw new Error(payload?.error?.message || 'Account deletion failed');
        }
        await ctx.signOut();
      },
      async getAccessToken() {
        if (mode === 'demo') {
          const current = readDemoUser();
          return current ? `demo.${current.id}` : null;
        }
        const { data } = await requireSupabase().auth.getSession();
        return data.session?.access_token ?? null;
      },
    };
    return ctx;
  }, [mode, status, user, persistKey, requireSupabase, signInWithOAuth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
