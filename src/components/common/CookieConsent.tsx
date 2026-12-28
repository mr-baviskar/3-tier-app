import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Cookie } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';

const STORAGE_KEY = 't3.cookie-consent';
type Choice = 'accepted' | 'declined';

/** Console routes render the app shell (sidebar + mobile nav); the banner stays
 *  off them so it can never cover that chrome. */
const CONSOLE_PATHS = new Set([
  '/',
  '/topology',
  '/modules',
  '/environments',
  '/source',
  '/costs',
  '/security',
  '/logs',
  '/deployments',
  '/docs',
  '/docs/aws',
  '/permissions',
  '/dashboard',
  '/connect-aws',
  '/settings',
]);

const PUBLIC_PATHS = new Set([
  '/welcome',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
]);

function readChoice(): Choice | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === 'accepted' || raw === 'declined' ? raw : null;
  } catch {
    return null;
  }
}

/**
 * Cookie notice. Shown once on the public surfaces; the visitor's choice is
 * remembered so it does not reappear. Kept out of the console shell so it never
 * sits on top of the sidebar or the mobile bottom nav.
 */
export function CookieConsent() {
  const { pathname } = useLocation();
  const { status } = useAuth();
  const [choice, setChoice] = useState<Choice | null>(() => readChoice());

  // Another tab may have answered while this one was open — stay in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setChoice(readChoice());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const inShell =
    CONSOLE_PATHS.has(pathname) ||
    (status === 'authenticated' && (pathname === '/manual' || !PUBLIC_PATHS.has(pathname)));

  if (choice || status === 'loading' || inShell) return null;

  const decide = (value: Choice) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      /* storage may be unavailable (private mode) — dismiss for this session */
    }
    setChoice(value);
  };

  return (
    <>
      {/* While the notice is open, blur and dim the whole page behind it so the
          choice reads as a focused modal moment. Matches the dialog/drawer
          overlays so it feels native to the design system. */}
      <div
        aria-hidden
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm animate-fade-in motion-reduce:animate-none"
      />
      <div
        role="region"
        aria-label="Cookie notice"
        className="pointer-events-none fixed inset-x-0 bottom-3 z-50 flex justify-center px-3 md:bottom-4"
      >
        <div className="pointer-events-auto w-full max-w-[400px] animate-fade-in rounded-lg border border-border bg-surface p-4 shadow-pop motion-reduce:animate-none">
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand/10 text-brand"
            >
              <Cookie className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-fg">Cookies on this site</p>
              <p className="mt-1 text-sm text-muted">
                We use essential cookies to keep you signed in and remember your theme. No
                advertising or third-party tracking. See the{' '}
                <Link
                  to="/manual"
                  className="font-medium text-brand transition hover:underline focus-ring"
                >
                  user manual
                </Link>{' '}
                for the full detail.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button size="sm" className="w-full sm:w-auto" onClick={() => decide('accepted')}>
              Accept all
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => decide('declined')}
            >
              Decline
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
