import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookMarked,
  Check,
  Keyboard,
  LifeBuoy,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionItem } from '@/components/ui/accordion';
import { ALL_NAV_ITEMS } from '@/lib/nav';
import { cn } from '@/lib/utils';

const STORAGE_KEY = 't3.manual.checklist';

interface ChecklistStep {
  id: string;
  label: string;
  description: string;
  to: string;
}

/** First-run path through the product. Each step links to the real surface. */
const CHECKLIST: ChecklistStep[] = [
  { id: 'account', label: 'Create your account', description: 'Sign up with email or a social provider.', to: '/signup' },
  { id: 'signin', label: 'Sign in to the console', description: 'Authenticate to reach the operations surface.', to: '/login' },
  { id: 'connect', label: 'Connect a read-only AWS account', description: 'Link an account using a cross-account IAM role.', to: '/connect-aws' },
  { id: 'console', label: 'Open the Console overview', description: 'Read live metrics, health and real resources.', to: '/' },
  { id: 'topology', label: 'Review the Topology', description: 'See how the three tiers connect end to end.', to: '/topology' },
  { id: 'settings', label: 'Set your preferences', description: 'Appearance, session timeout and more.', to: '/settings' },
];

const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: '⌘ / Ctrl + K', label: 'Open the command palette' },
  { keys: '⌘ / Ctrl + B', label: 'Collapse or expand the sidebar' },
  { keys: '?', label: 'Show the keyboard shortcuts panel' },
  { keys: 'g then c', label: 'Go to Console' },
  { keys: 'g then t', label: 'Go to Topology' },
  { keys: 'g then m', label: 'Go to Modules' },
  { keys: 'g then d', label: 'Go to Docs' },
  { keys: 'g then u', label: 'Go to this User Manual' },
];

const FAQ: { id: string; q: string; a: string }[] = [
  {
    id: 'aws',
    q: 'Do I need to give the console access to my AWS account?',
    a: 'Yes — but only through a read-only cross-account IAM role. No credentials are stored; the console assumes the role you create and can only read CloudWatch, Cost Explorer and resource metadata.',
  },
  {
    id: 'data',
    q: 'Is the data shown real or simulated?',
    a: 'Everything is real. Metrics, topology, costs, security findings and logs are read from your connected account and the connected repository. Nothing is fabricated — empty states mean the source genuinely returned nothing.',
  },
  {
    id: 'theme',
    q: 'How do I switch between light and dark?',
    a: 'Use the theme toggle in the top bar, or run “Switch to dark/light theme” from the command palette (⌘ / Ctrl + K). Your choice is remembered on this device.',
  },
  {
    id: 'find',
    q: 'How do I find a page quickly?',
    a: 'Open the command palette with ⌘ / Ctrl + K and type any page, module or document — or use the “g then …” shortcuts listed in the Keyboard tab.',
  },
  {
    id: 'timeout',
    q: 'Why was I signed out automatically?',
    a: 'For safety, the console signs you out after a period of inactivity. You can adjust the idle timeout under Settings.',
  },
];

/** Persisted checklist state — survives reloads, no store changes needed. */
function useChecklist() {
  const [done, setDone] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
    } catch {
      /* storage may be unavailable (private mode) — progress simply won't persist */
    }
  }, [done]);

  return {
    done,
    toggle: (id: string) => setDone((prev) => ({ ...prev, [id]: !prev[id] })),
    reset: () => setDone({}),
  };
}

export default function UserManualPage() {
  const { done, toggle, reset } = useChecklist();
  const [query, setQuery] = useState('');

  const completed = CHECKLIST.filter((step) => done[step.id]).length;
  const percent = Math.round((completed / CHECKLIST.length) * 100);

  const topics = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_NAV_ITEMS;
    return ALL_NAV_ITEMS.filter((item) => `${item.label} ${item.description}`.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Manual"
        description="A hands-on guide to the console: set up your account, learn each area, and find answers — without leaving the app."
        badge={<Badge tone="brand">Interactive</Badge>}
      />

      <Tabs defaultValue="start">
        <div className="scroll-x">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="start" className="whitespace-nowrap">
              Getting started
            </TabsTrigger>
            <TabsTrigger value="tour" className="whitespace-nowrap">
              Feature tour
            </TabsTrigger>
            <TabsTrigger value="keys" className="whitespace-nowrap">
              Keyboard
            </TabsTrigger>
            <TabsTrigger value="faq" className="whitespace-nowrap">
              FAQ
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ── Getting started ─────────────────────────────────────────── */}
        <TabsContent value="start" className="space-y-5">
          <Card>
            <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <CardTitle>Setup checklist</CardTitle>
                <CardDescription>
                  {completed} of {CHECKLIST.length} steps complete — your progress is saved on this device.
                </CardDescription>
              </div>
              {completed > 0 && (
                <Button variant="ghost" size="sm" onClick={reset} className="self-start">
                  <RotateCcw className="h-4 w-4" /> Reset
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-5">
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-surface-2"
                role="progressbar"
                aria-valuenow={completed}
                aria-valuemin={0}
                aria-valuemax={CHECKLIST.length}
                aria-label="Setup progress"
              >
                <div
                  className="h-full rounded-full bg-brand transition-[width] duration-700 ease-out"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <ul className="space-y-2">
                {CHECKLIST.map((step, index) => {
                  const isDone = !!done[step.id];
                  return (
                    <li
                      key={step.id}
                      className={cn(
                        'flex items-start gap-3 rounded-md border p-3 transition duration-base',
                        isDone ? 'border-success/30 bg-success/5' : 'border-border bg-surface',
                      )}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        aria-label={`Mark “${step.label}” as ${isDone ? 'not done' : 'done'}`}
                        onClick={() => toggle(step.id)}
                        className={cn(
                          'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition duration-fast focus-ring',
                          isDone
                            ? 'border-success bg-success text-white'
                            : 'border-border text-transparent hover:border-brand',
                        )}
                      >
                        <Check className="h-3 w-3" aria-hidden />
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className={cn('text-sm font-medium', isDone ? 'text-muted line-through' : 'text-fg')}>
                          <span className="mr-1.5 text-muted">{index + 1}.</span>
                          {step.label}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">{step.description}</p>
                      </div>

                      <Link
                        to={step.to}
                        className="mt-0.5 inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-border px-2.5 text-xs font-medium text-muted transition duration-fast hover:border-brand/40 hover:text-fg focus-ring"
                      >
                        Open <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>

          <Card className="border-brand/30 bg-brand/5">
            <CardContent className="flex flex-col items-start gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden />
                <div>
                  <p className="text-sm font-medium text-fg">New here? Take the guided tour.</p>
                  <p className="text-xs text-muted">A short walkthrough appears the first time you open the console.</p>
                </div>
              </div>
              <Link
                to="/"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-brand-fg shadow-card transition duration-fast hover:brightness-110 focus-ring"
              >
                Open Console <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Feature tour ────────────────────────────────────────────── */}
        <TabsContent value="tour" className="space-y-5">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search areas of the console…"
              aria-label="Search the feature tour"
              className="h-11 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-fg placeholder:text-muted focus-ring"
            />
          </div>

          {topics.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="No areas match"
              description="Try a different search term."
              action={{ label: 'Clear search', onClick: () => setQuery('') }}
            />
          ) : (
            <nav aria-label="Console areas" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {topics.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="group flex items-start gap-3 rounded-lg border border-border bg-surface p-4 shadow-card transition duration-base hover:border-brand/40 hover:shadow-pop focus-ring"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand/10 text-brand" aria-hidden>
                    <item.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 text-sm font-medium text-fg">
                      {item.label}
                      <ArrowRight className="h-3.5 w-3.5 -translate-x-1 text-muted opacity-0 transition duration-fast group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">{item.description}</span>
                  </span>
                </Link>
              ))}
            </nav>
          )}
        </TabsContent>

        {/* ── Keyboard ────────────────────────────────────────────────── */}
        <TabsContent value="keys">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Keyboard className="h-4 w-4 text-muted" aria-hidden />
                <CardTitle>Keyboard shortcuts</CardTitle>
              </div>
              <CardDescription>Move around the console without touching the mouse.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border/60">
                {SHORTCUTS.map((shortcut) => (
                  <li key={shortcut.keys} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-sm text-muted">{shortcut.label}</span>
                    <kbd className="shrink-0 rounded border border-border bg-surface-2 px-2 py-1 font-mono text-xs text-fg">
                      {shortcut.keys}
                    </kbd>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted">
                Tip: press <kbd className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-fg">?</kbd>{' '}
                anywhere to open the full shortcuts panel.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── FAQ ─────────────────────────────────────────────────────── */}
        <TabsContent value="faq">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <LifeBuoy className="h-4 w-4 text-muted" aria-hidden />
                <CardTitle>Frequently asked questions</CardTitle>
              </div>
              <CardDescription>Common questions about access, data and navigation.</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion allowMultiple={false}>
                {FAQ.map((item) => (
                  <AccordionItem key={item.id} id={item.id} title={item.q}>
                    {item.a}
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>

          <Card className="mt-5">
            <CardContent className="flex flex-col items-start gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <BookMarked className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden />
                <div>
                  <p className="text-sm font-medium text-fg">Still have questions?</p>
                  <p className="text-xs text-muted">Browse the deeper docs, or read the source and API sandbox.</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Link
                  to="/docs"
                  className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-medium text-fg transition duration-fast hover:bg-surface-2 focus-ring"
                >
                  Docs
                </Link>
                <Link
                  to="/source"
                  className="inline-flex h-10 items-center rounded-md bg-brand px-4 text-sm font-medium text-brand-fg shadow-card transition duration-fast hover:brightness-110 focus-ring"
                >
                  Source
                </Link>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
