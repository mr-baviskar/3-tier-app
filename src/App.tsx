import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute, FullPageLoader } from '@/components/auth/ProtectedRoute';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { CookieConsent } from '@/components/common/CookieConsent';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/hooks/useTheme';
import { useIdleTimeout } from '@/hooks/useIdleTimeout';
import { Skeleton } from '@/components/ui/skeleton';

const ConsolePage = lazy(() => import('@/pages/ConsolePage'));
const TopologyPage = lazy(() => import('@/pages/TopologyPage'));
const ModulesPage = lazy(() => import('@/pages/ModulesPage'));
const EnvironmentsPage = lazy(() => import('@/pages/EnvironmentsPage'));
const SourcePage = lazy(() => import('@/pages/SourcePage'));
const DocsPage = lazy(() => import('@/pages/DocsPage'));
const DocsAwsPage = lazy(() => import('@/pages/DocsAwsPage'));
const PermissionsPage = lazy(() => import('@/pages/PermissionsPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const ConnectAwsPage = lazy(() => import('@/pages/ConnectAwsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const LandingPage = lazy(() => import('@/pages/LandingPage'));
const CostExplorerPage = lazy(() => import('@/pages/CostExplorerPage'));
const SecurityPage = lazy(() => import('@/pages/SecurityPage'));
const LogsPage = lazy(() => import('@/pages/LogsPage'));
const DeploymentsPage = lazy(() => import('@/pages/DeploymentsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const UserManualPage = lazy(() => import('@/pages/UserManualPage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const SignupPage = lazy(() => import('@/pages/auth/SignupPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('@/pages/auth/VerifyEmailPage'));

function RouteFallback() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

/** Suspense + error boundary so every lazy route shares the same loading
 *  skeleton and a failed chunk import shows a recoverable page, not a blank one. */
function page(element: React.ReactNode) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<RouteFallback />}>{element}</Suspense>
    </ErrorBoundary>
  );
}

/**
 * Always-available 404. Signed-out visitors get a chrome-less page so an
 * unknown URL resolves to a real "not found" instead of being swallowed by the
 * login redirect; signed-in operators get it inside the console shell.
 */
function NotFoundRoute() {
  const { status } = useAuth();
  if (status === 'loading') return <FullPageLoader />;
  if (status === 'unauthenticated') return page(<NotFoundPage standalone />);
  return (
    <ProtectedRoute>
      <AppShell>{page(<NotFoundPage />)}</AppShell>
    </ProtectedRoute>
  );
}

/**
 * The User Manual is linked from the public welcome page as well as the console
 * sidebar - so it is never dashboard-only. Signed-out visitors read it
 * chrome-less; signed-in operators read it inside the console shell.
 */
function ManualRoute() {
  const { status } = useAuth();
  if (status === 'loading') return <FullPageLoader />;
  if (status === 'unauthenticated') return page(<UserManualPage standalone />);
  return (
    <ProtectedRoute>
      <AppShell>{page(<UserManualPage />)}</AppShell>
    </ProtectedRoute>
  );
}

export default function App() {
  useTheme();
  useIdleTimeout();

  return (
    <>
      <Routes>
      {/* Public marketing + auth surfaces (no app shell chrome). These are the
          only routes reachable without a session. */}
      <Route path="/welcome" element={page(<LandingPage />)} />
      <Route path="/login" element={page(<LoginPage />)} />
      <Route path="/signup" element={page(<SignupPage />)} />
      <Route path="/forgot-password" element={page(<ForgotPasswordPage />)} />
      <Route path="/reset-password" element={page(<ResetPasswordPage />)} />
      <Route path="/verify-email" element={page(<VerifyEmailPage />)} />
      {/* Public, chrome-less manual so visitors can read it before signing up. */}
      <Route path="/manual" element={<ManualRoute />} />

      {/* Everything inside the console shell requires a signed-in session: the
          gate wraps the whole layout so no console chrome (sidebar, topbar) can
          ever flash for a signed-out visitor. */}
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={page(<ConsolePage />)} />
        <Route path="topology" element={page(<TopologyPage />)} />
        <Route path="modules" element={page(<ModulesPage />)} />
        <Route path="environments" element={page(<EnvironmentsPage />)} />
        <Route path="source" element={page(<SourcePage />)} />
        <Route path="costs" element={page(<CostExplorerPage />)} />
        <Route path="security" element={page(<SecurityPage />)} />
        <Route path="logs" element={page(<LogsPage />)} />
        <Route path="deployments" element={page(<DeploymentsPage />)} />
        <Route path="docs" element={page(<DocsPage />)} />
        <Route path="docs/aws" element={page(<DocsAwsPage />)} />
        <Route path="permissions" element={page(<PermissionsPage />)} />
        <Route path="dashboard" element={page(<DashboardPage />)} />
        <Route path="connect-aws" element={page(<ConnectAwsPage />)} />
        <Route path="settings" element={page(<SettingsPage />)} />
      </Route>

      {/* Catch-all is public: an unknown URL always resolves to a real 404
          (chrome-less when signed out, inside the console when signed in). */}
      <Route path="*" element={<NotFoundRoute />} />
      </Routes>
      <CookieConsent />
    </>
  );
}
