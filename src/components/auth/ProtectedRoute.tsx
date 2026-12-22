import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '@/lib/auth';
import { Skeleton } from '@/components/ui/skeleton';

function FullPageLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg p-6" aria-busy="true" aria-live="polite">
      <div className="w-full max-w-sm space-y-3">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-4 h-11 w-full" />
      </div>
    </div>
  );
}

/**
 * SPA equivalent of Next.js middleware. The console is gated in full: any
 * route that is not an auth/marketing surface redirects a signed-out visitor to
 * /login, preserving the intended destination in `?next=` so they land where
 * they meant to go after signing in. The product root is treated specially so a
 * first-time visitor sees the marketing page rather than a bare login form.
 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullPageLoader />;
  if (status === 'unauthenticated') {
    if (location.pathname === '/') return <Navigate to="/welcome" replace />;
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <>{children}</>;
}

export { FullPageLoader };
