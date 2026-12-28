import { useMemo, useState } from 'react';
import { Loader2, Plus, Save, Send, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import { cn, relativeTime } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import { CodeBlock } from '@/components/common/CodeBlock';
import { CopyButton } from '@/components/common/CopyButton';
import { env } from '@/lib/env';

const METHODS = ['GET', 'POST', 'PUT', 'DELETE'] as const;
type Method = (typeof METHODS)[number];

/**
 * The sandbox may only call the app's OWN API surface - never an arbitrary
 * host. This blocks the sandbox from being repurposed as a generic open proxy
 * (SSRF-style abuse) while still exercising every real backend endpoint.
 */
const APPROVED_PREFIXES = ['/api/', '/health', '/ready'];

function resolveTarget(raw: string): { ok: true; url: string } | { ok: false; reason: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, reason: 'Enter a URL or path, e.g. /api/info.' };
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
  let parsed: URL;
  try {
    parsed = new URL(trimmed, env.apiBaseUrl || origin);
  } catch {
    return { ok: false, reason: 'That is not a valid URL.' };
  }
  const apiOrigin = env.apiBaseUrl ? new URL(env.apiBaseUrl, origin).origin : origin;
  const appOrigin = typeof window !== 'undefined' ? window.location.origin : origin;
  if (parsed.origin !== appOrigin && parsed.origin !== apiOrigin) {
    return { ok: false, reason: `Blocked: only this app's own API origin is allowed (got ${parsed.origin}).` };
  }
  if (!APPROVED_PREFIXES.some((p) => parsed.pathname === p.replace(/\/$/, '') || parsed.pathname.startsWith(p))) {
    return { ok: false, reason: 'Blocked: only approved endpoints (/api/*, /health, /ready) may be called.' };
  }
  return { ok: true, url: parsed.toString() };
}


interface HeaderRow {
  id: string;
  key: string;
  value: string;
}

interface ResponseState {
  ok: boolean;
  status: number;
  statusText: string;
  timeMs: number;
  headers: { key: string; value: string }[];
  text: string;
  json: unknown | null;
}

let uid = 0;
const nextId = () => `h${(uid += 1)}`;

function row(key = '', value = ''): HeaderRow {
  return { id: nextId(), key, value };
}

const INPUT_CLASS =
  'h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-fg placeholder:text-muted focus-ring';

function statusTone(status: number): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status >= 200 && status < 300) return 'success';
  if (status >= 400 && status < 500) return 'warning';
  if (status >= 500) return 'danger';
  return 'neutral';
}

function buildCurl(method: Method, url: string, headers: HeaderRow[], body: string) {
  const parts = [`curl -X ${method}`, `'${url}'`];
  headers
    .filter((h) => h.key.trim())
    .forEach((h) => parts.push(`-H '${h.key.trim()}: ${h.value}'`));
  if (method !== 'GET' && body.trim()) parts.push(`-d '${body.replace(/'/g, "'\\''")}'`);
  return parts.join(' \\\n  ');
}

/** Interactive request builder for the local Node/Express API. Starts empty. */
export default function ApiSandbox() {
  const [method, setMethod] = useState<Method>('GET');
  const [url, setUrl] = useState('');
  const [headers, setHeaders] = useState<HeaderRow[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<ResponseState | null>(null);

  const savedRequests = useAppStore((s) => s.savedRequests);
  const saveRequest = useAppStore((s) => s.saveRequest);
  const removeRequest = useAppStore((s) => s.removeRequest);

  const headersObject = useMemo(() => {
    const obj: Record<string, string> = {};
    headers.forEach((h) => {
      if (h.key.trim()) obj[h.key.trim()] = h.value;
    });
    return obj;
  }, [headers]);

  const curl = useMemo(() => buildCurl(method, url, headers, body), [method, url, headers, body]);
  const target = useMemo(() => (url.trim() ? resolveTarget(url) : null), [url]);

  async function send() {
    if (loading) return;
    const resolved = resolveTarget(url);
    if (!resolved.ok) {
      toast.error('Request blocked', { description: resolved.reason });
      return;
    }
    setLoading(true);
    setResponse(null);
    const started = performance.now();
    try {
      const res = await fetch(resolved.url, {
        method,
        headers: headersObject,
        body: method === 'GET' || !body.trim() ? undefined : body,
      });
      const text = await res.text();
      const timeMs = performance.now() - started;
      const contentType = res.headers.get('content-type') ?? '';
      let json: unknown | null = null;
      if (contentType.includes('json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
        try {
          json = JSON.parse(text);
        } catch {
          json = null;
        }
      }
      setResponse({
        ok: res.ok,
        status: res.status,
        statusText: res.statusText,
        timeMs,
        headers: Array.from(res.headers.entries()).map(([key, value]) => ({ key, value })),
        text,
        json,
      });
    } catch (err) {
      toast.error('Request failed', {
        description: err instanceof Error ? err.message : 'Network error',
      });
    } finally {
      setLoading(false);
    }
  }

  function saveCurrent() {
    if (!url.trim()) {
      toast.error('Nothing to save', { description: 'Enter a URL first.' });
      return;
    }
    saveRequest({ method, url, headers: headersObject, body });
    toast.success('Request saved');
  }

  function loadSaved(request: { method: string; url: string; headers: Record<string, string>; body: string }) {
    setMethod((METHODS as readonly string[]).includes(request.method) ? (request.method as Method) : 'GET');
    setUrl(request.url);
    setBody(request.body);
    setHeaders(
      Object.entries(request.headers).length
        ? Object.entries(request.headers).map(([key, value]) => row(key, value))
        : [row()],
    );
    setResponse(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>API sandbox</CardTitle>
        <CardDescription>
          Call an approved endpoint on this app&rsquo;s own API (<code className="font-mono">/api/*</code>,{' '}
          <code className="font-mono">/health</code>, <code className="font-mono">/ready</code>). Arbitrary hosts are
          blocked, so the sandbox can never be used as an open proxy.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={method}
            aria-label="HTTP method"
            onChange={(event) => setMethod(event.target.value as Method)}
            className={cn(INPUT_CLASS, 'font-mono sm:w-28')}
          >
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void send();
            }}
            placeholder="/api/info"
            aria-label="Request URL"
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
            className={cn(INPUT_CLASS, 'flex-1 font-mono')}
          />
          <Tooltip content="Send the request now (Ctrl/⌘ + Enter)">
            <Button
              onClick={() => void send()}
              disabled={loading || (target !== null && !target.ok)}
              aria-busy={loading}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send
            </Button>
          </Tooltip>
        </div>

        {target && !target.ok && (
          <p className="text-xs text-danger" role="alert">
            {target.reason}
          </p>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">Headers</span>
            <Button variant="ghost" size="sm" onClick={() => setHeaders((prev) => [...prev, row()])}>
              <Plus className="h-3.5 w-3.5" />
              Add header
            </Button>
          </div>
          {headers.length === 0 ? (
            <p className="text-xs text-muted">No headers. Add one if the endpoint requires it.</p>
          ) : (
            <div className="space-y-2">
              {headers.map((h) => (
                <div key={h.id} className="flex items-center gap-2">
                  <input
                    value={h.key}
                    onChange={(event) =>
                      setHeaders((prev) => prev.map((r) => (r.id === h.id ? { ...r, key: event.target.value } : r)))
                    }
                    placeholder="Header"
                    aria-label="Header name"
                    className={cn(INPUT_CLASS, 'font-mono')}
                  />
                  <input
                    value={h.value}
                    onChange={(event) =>
                      setHeaders((prev) => prev.map((r) => (r.id === h.id ? { ...r, value: event.target.value } : r)))
                    }
                    placeholder="Value"
                    aria-label="Header value"
                    className={cn(INPUT_CLASS, 'font-mono')}
                  />
                  <Tooltip content="Remove this header from the request">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Remove header"
                      onClick={() => setHeaders((prev) => prev.filter((r) => r.id !== h.id))}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </Tooltip>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="api-sandbox-body" className="text-xs font-medium uppercase tracking-wide text-muted">
            JSON body {method === 'GET' && <span className="normal-case text-muted/70">(disabled for GET)</span>}
          </label>
          <textarea
            id="api-sandbox-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            disabled={method === 'GET'}
            rows={6}
            spellCheck={false}
            className={cn(
              'w-full rounded-md border border-border bg-surface p-3 font-mono text-xs text-fg focus-ring disabled:cursor-not-allowed disabled:opacity-60',
            )}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CopyButton value={curl} label="Copy as cURL" />
          <Button variant="outline" size="sm" onClick={saveCurrent}>
            <Save className="h-3.5 w-3.5" />
            Save request
          </Button>
        </div>

        <p className="text-xs text-muted">
          Press <kbd className="rounded border border-border px-1 font-mono">Ctrl</kbd>/
          <kbd className="rounded border border-border px-1 font-mono">⌘</kbd> +{' '}
          <kbd className="rounded border border-border px-1 font-mono">Enter</kbd> to send. Relative paths resolve to
          this app&rsquo;s own API; requests to any other host are blocked.
        </p>

        {response && (
          <div className="overflow-hidden rounded-md border border-border">
            <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface-2/60 px-3 py-2">
              <Badge tone={statusTone(response.status)} data-testid="response-status">
                {response.status} {response.statusText}
              </Badge>
              <span className="text-xs text-muted">{response.timeMs.toFixed(1)} ms</span>
            </div>
            <div className="space-y-3 p-3">
              <div>
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Response headers</p>
                <ul className="space-y-0.5">
                  {response.headers.map((h) => (
                    <li key={h.key} className="flex gap-2 font-mono text-xs">
                      <span className="text-brand">{h.key}:</span>
                      <span className="break-all text-muted">{h.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div data-testid="response-body">
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Body</p>
                {response.json !== null ? (
                  <CodeBlock code={JSON.stringify(response.json, null, 2)} lang="json" maxHeight="22rem" />
                ) : (
                  <pre className="max-h-[22rem] overflow-auto rounded-md border border-border bg-surface-2/60 p-3 font-mono text-xs text-fg">
                    {response.text || '(empty body)'}
                  </pre>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Saved requests</span>
          {savedRequests.length === 0 ? (
            <p className="text-xs text-muted">Nothing saved yet. Use “Save request” to keep a request for later.</p>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-md border border-border">
              {savedRequests.map((request) => (
                <li key={request.id} className="flex items-center gap-2 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => loadSaved(request)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left focus-ring"
                  >
                    <Badge tone="neutral" className="shrink-0 font-mono">
                      {request.method}
                    </Badge>
                    <Tooltip content={request.url}>
                      <span className="truncate font-mono text-xs text-fg">{request.url}</span>
                    </Tooltip>
                    <span className="ml-auto shrink-0 text-[11px] text-muted">{relativeTime(request.at)}</span>
                  </button>
                  <Tooltip content="Delete this saved request">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete saved request ${request.url}`}
                      onClick={() => removeRequest(request.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </Tooltip>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
