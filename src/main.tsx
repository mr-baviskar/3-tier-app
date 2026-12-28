import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { CSSProperties } from 'react';
import { AuthProvider } from '@/lib/auth';
import { I18nProvider } from '@/lib/i18n';
import App from './App';
import './index.css';

// Dev-only layout audit helper - exposes `window.__auditOverflow()`.
// Tree-shaken out of production builds (see src/scripts/overflow-audit.ts).
if (import.meta.env.DEV) void import('./scripts/overflow-audit');

// Vite raises `vite:preloadError` when a lazily-imported chunk fails to load.
// The usual cause in production is a redeploy: a stale tab still asks for a
// chunk hash that no longer exists, and the SPA rewrite answers with HTML, so
// the module import fails and the route would otherwise go blank. Reload once
// to pick up the new build; the ErrorBoundary covers anything that remains.
window.addEventListener('vite:preloadError', () => {
  const key = 't3:preload-reloaded';
  if (sessionStorage.getItem(key)) return;
  try {
    sessionStorage.setItem(key, '1');
  } catch {
    /* private mode: fall through to the reload anyway */
  }
  window.location.reload();
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 30_000 },
  },
});

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={150}>
        <I18nProvider>
          <AuthProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
            <Toaster
              position="bottom-right"
              closeButton
              theme="system"
              duration={5000}
              visibleToasts={3}
              offset={{ bottom: 'calc(env(safe-area-inset-bottom) + 5rem)', right: '16px' }}
              mobileOffset={{ bottom: 'calc(env(safe-area-inset-bottom) + 5rem)', left: '16px', right: '16px' }}
              toastOptions={{
                className: 't3-toast',
                classNames: { closeButton: 't3-toast-close' },
              }}
              style={{ '--width': 'min(420px, calc(100vw - 32px))' } as CSSProperties}
            />
          </AuthProvider>
        </I18nProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
