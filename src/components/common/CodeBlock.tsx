import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { CopyButton } from './CopyButton';

type Lang = 'hcl' | 'bash' | 'json' | 'js' | 'text';

const KEYWORDS: Record<Lang, string[]> = {
  hcl: ['resource', 'variable', 'output', 'module', 'data', 'provider', 'terraform', 'locals', 'true', 'false', 'null', 'for_each', 'count'],
  bash: ['aws', 'sudo', 'systemctl', 'curl', 'npm', 'node', 'docker', 'cd', 'export', 'echo', 'if', 'then', 'fi', 'set', 'yum', 'dnf', 'chmod', 'chown', 'install', 'exec'],
  json: ['true', 'false', 'null'],
  js: ['const', 'let', 'var', 'function', 'return', 'require', 'import', 'export', 'new', 'await', 'async', 'if', 'else', 'for', 'of', 'class', 'extends', 'await'],
  text: [],
};

interface Token {
  text: string;
  cls: string;
}

function tokenize(code: string, lang: Lang): Token[] {
  const kw = KEYWORDS[lang] ?? [];
  const parts = [
    '(?<comment>#[^\\n]*|//[^\\n]*)',
    '(?<string>"(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)*\'|`(?:[^`\\\\]|\\\\.)*`)',
    '(?<variable>\\$\\{[^}]*\\})',
    '(?<number>\\b\\d+(?:\\.\\d+)?\\b)',
  ];
  if (kw.length) parts.push(`(?<keyword>\\b(?:${kw.join('|')})\\b)`);
  parts.push('(?<punct>[{}()\\[\\]:,;=])');

  const re = new RegExp(parts.join('|'), 'gm');
  const tokens: Token[] = [];
  let last = 0;
  for (const match of code.matchAll(re)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ text: code.slice(last, index), cls: '' });
    const groups = match.groups ?? {};
    const type = Object.keys(groups).find((k) => groups[k] !== undefined);
    tokens.push({ text: match[0], cls: STYLE[type ?? ''] ?? '' });
    last = index + match[0].length;
  }
  if (last < code.length) tokens.push({ text: code.slice(last), cls: '' });
  return tokens;
}

const STYLE: Record<string, string> = {
  comment: 'text-muted italic',
  string: 'text-success',
  variable: 'text-info',
  number: 'text-warning',
  keyword: 'text-brand font-medium',
  punct: 'text-muted',
};

export function CodeBlock({
  code,
  lang = 'hcl',
  filename,
  className,
  maxHeight = '32rem',
}: {
  code: string;
  lang?: Lang;
  filename?: string;
  className?: string;
  maxHeight?: string;
}) {
  const tokens = useMemo(() => tokenize(code, lang), [code, lang]);
  const lines = code.split('\n').length;

  return (
    <div className={cn('min-w-0 overflow-hidden rounded-md border border-border bg-surface-2/60', className)}>
      <div className="flex items-center justify-between border-b border-border bg-surface px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-danger/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
          </span>
          {filename && <span className="font-mono text-xs text-muted">{filename}</span>}
        </div>
        <CopyButton value={code} label="Copy" />
      </div>
      <div className="flex" style={{ maxHeight }}>
        <div
          aria-hidden
          className="select-none border-r border-border bg-surface-2/40 px-3 py-3 text-right font-mono text-xs leading-relaxed text-muted"
        >
          {Array.from({ length: lines }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <pre className="flex-1 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed">
          <code>
            {tokens.map((t, i) => (
              <span key={i} className={t.cls}>
                {t.text}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
