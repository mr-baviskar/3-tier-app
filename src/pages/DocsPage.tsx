import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, Search } from 'lucide-react';
import { DOCS } from '@/data/docs';
import { Markdown } from '@/components/docs/Markdown';
import { extractHeadings } from '@/lib/markdown';
import Flashcards from '@/components/docs/Flashcards';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tooltip } from '@/components/ui/tooltip';

export default function DocsPage() {
  const pushRecent = useAppStore((s) => s.pushRecent);
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [activeHeading, setActiveHeading] = useState('');
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    pushRecent({ path: '/docs', label: 'Docs' });
  }, [pushRecent]);

  const selectedId = searchParams.get('doc');
  const selected = DOCS.find((doc) => doc.id === selectedId) ?? DOCS[0];

  const normalized = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      normalized
        ? DOCS.filter((doc) => `${doc.title} ${doc.description} ${doc.markdown}`.toLowerCase().includes(normalized))
        : DOCS,
    [normalized],
  );

  const headings = useMemo(() => extractHeadings(selected.markdown), [selected]);

  const selectDoc = useCallback(
    (id: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('doc', id);
          return next;
        },
        { replace: true },
      );
      setActiveHeading('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setSearchParams],
  );

  // Scroll-spy over the rendered heading anchors.
  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;
    const elements = Array.from(container.querySelectorAll<HTMLElement>('h1[id], h2[id], h3[id]'));
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveHeading(visible[0].target.id);
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0 },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [selected.id]);

  // Honour a deep-linked heading anchor on first paint of a guide.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const element = document.getElementById(hash);
    if (element) requestAnimationFrame(() => element.scrollIntoView({ block: 'start' }));
  }, [selected.id]);

  function goToHeading(id: string) {
    const element = document.getElementById(id);
    if (!element) return;
    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.history.replaceState(null, '', `#${id}`);
    setActiveHeading(id);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Documentation & Knowledge Base"
        description="Architecture, deployment, security and troubleshooting guides for the three-tier stack — with a built-in self-test."
        badge={<Badge tone="brand">{DOCS.length} guides</Badge>}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <aside className="space-y-3 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-auto">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <Tooltip content="Matches guide titles, descriptions and full text">
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search guides…"
                aria-label="Search guides"
                className="h-10 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-fg placeholder:text-muted focus-ring"
              />
            </Tooltip>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No guides match"
              description="Try a different search term."
              className="py-8"
            />
          ) : (
            <ul className="space-y-2">
              {filtered.map((doc) => {
                const isSelected = doc.id === selected.id;
                return (
                  <li key={doc.id}>
                    <button
                      type="button"
                      onClick={() => selectDoc(doc.id)}
                      aria-current={isSelected}
                      className={cn(
                        'w-full rounded-md border p-3 text-left transition duration-fast focus-ring',
                        isSelected
                          ? 'border-brand/40 bg-brand/5'
                          : 'border-border bg-surface hover:border-brand/30',
                      )}
                    >
                      <p className={cn('text-sm font-medium', isSelected ? 'text-brand' : 'text-fg')}>{doc.title}</p>
                      <p className="mt-0.5 text-xs text-muted">{doc.description}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <div className="min-w-0 space-y-5">
          <Card>
            <CardContent>
              <div ref={contentRef} className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-fg">{selected.title}</h2>
                  <p className="text-sm text-muted">{selected.description}</p>
                </div>

                {headings.length > 0 && (
                <nav aria-label="On this page" className="rounded-md border border-border bg-surface-2/40 p-3">
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">On this page</p>
                  <ul className="space-y-1">
                    {headings.map((heading) => (
                      <li key={heading.id} style={{ paddingLeft: (heading.level - 1) * 12 }}>
                        <a
                          href={`#${heading.id}`}
                          onClick={(event) => {
                            event.preventDefault();
                            goToHeading(heading.id);
                          }}
                          className={cn(
                            'block truncate text-xs transition duration-fast',
                            activeHeading === heading.id ? 'font-medium text-brand' : 'text-muted hover:text-fg',
                          )}
                        >
                          {heading.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}

                <Markdown source={selected.markdown} />
              </div>
            </CardContent>
          </Card>

          <section className="space-y-3" aria-labelledby="interview-self-test">
            <h2 id="interview-self-test" className="text-lg font-semibold tracking-tight text-fg">
              Interview self-test
            </h2>
            <Flashcards />
          </section>
        </div>
      </div>
    </div>
  );
}
