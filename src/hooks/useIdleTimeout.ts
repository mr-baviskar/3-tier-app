import { useEffect } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth';
import { useAppStore } from '@/store/useAppStore';

/** Events that count as user activity and reset the idle timer. */
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

/**
 * Sign the user out after a period of inactivity, as a defence-in-depth measure
 * for unattended devices. The window is configurable in Settings (0 disables
 * it). This complements — never replaces — server-side token expiry: the
 * session is revoked locally and, for Supabase accounts, the refresh token is
 * dropped so it cannot be replayed.
 */
export function useIdleTimeout() {
  const { status, signOut } = useAuth();
  const minutes = useAppStore((s) => s.sessionTimeoutMin);

  useEffect(() => {
    if (status !== 'authenticated' || minutes <= 0) return;

    let timer = 0;
    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(async () => {
        try {
          await signOut();
          toast.info('Signed out', { description: 'Your session timed out after a period of inactivity.' });
        } catch {
          /* the session is already unusable; nothing more to do */
        }
      }, minutes * 60_000);
    };

    const onActivity = () => arm();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') arm();
    };

    ACTIVITY_EVENTS.forEach((event) => window.addEventListener(event, onActivity, { passive: true }));
    document.addEventListener('visibilitychange', onVisibility);
    arm();

    return () => {
      window.clearTimeout(timer);
      ACTIVITY_EVENTS.forEach((event) => window.removeEventListener(event, onActivity));
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [status, minutes, signOut]);
}
