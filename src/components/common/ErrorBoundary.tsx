import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/common/Container';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Catches a failed route render — including a rejected `lazy()` import, which
 * happens in the field when a redeploy removes a hashed chunk hash that a stale
 * tab is still requesting (the Vercel SPA rewrite then serves HTML for the .js,
 * so the module import fails). Without this, such a failure unmounts the whole
 * route tree and the user sees a blank page with no way forward. Here we keep a
 * readable message and a reload action so the page is never blank.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Surface it for diagnostics without breaking the render.
    console.error('Route failed to render:', error, info.componentStack);
  }

  private reload = () => {
    window.location.reload();
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-[50vh] items-center py-10">
        <Container width="auth">
          <div
            role="alert"
            className="w-full rounded-lg border border-border bg-surface p-6 text-center shadow-card sm:p-8"
          >
            <div
              className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-warning/15 text-warning"
              aria-hidden
            >
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="mt-5 text-fluid-h2 font-semibold text-fg">This page didn’t load</h1>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
              Something went wrong while opening this page. This usually happens right after an update — reloading
              picks up the latest version.
            </p>
            <div className="mt-6 flex justify-center">
              <Button onClick={this.reload}>
                <RotateCw className="h-4 w-4" aria-hidden /> Reload
              </Button>
            </div>
          </div>
        </Container>
      </div>
    );
  }
}
