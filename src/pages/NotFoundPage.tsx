import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { NAV_ITEMS, OPS_ITEMS } from '@/lib/nav';

/** Friendly, links-forward 404 that keeps the console chrome and helps recover. */
export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page not found · Three-Tier Console';
  }, []);

  const suggestions = [...NAV_ITEMS.slice(1), ...OPS_ITEMS];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Page not found"
        description="That route doesn’t exist in the console. Here are some places that do."
      />
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-surface-2 text-muted" aria-hidden>
            <Compass className="h-6 w-6" />
          </span>
          <div>
            <p className="text-lg font-semibold">404</p>
            <p className="mt-1 text-sm text-muted">We couldn’t find the page you were looking for.</p>
          </div>
          <Link
            to="/"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-brand-fg shadow-card transition duration-fast hover:brightness-110 focus-ring"
          >
            <Home className="h-4 w-4" aria-hidden /> Back to console
          </Link>
        </CardContent>
      </Card>

      <nav aria-label="Suggested pages" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {suggestions.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4 shadow-card transition duration-base hover:border-brand/40 hover:shadow-pop focus-ring"
          >
            <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-fg">{item.label}</span>
              <span className="block text-xs text-muted">{item.description}</span>
            </span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
