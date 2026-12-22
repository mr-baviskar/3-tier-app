import { Fragment, type ReactNode } from 'react';
import { CodeBlock } from '@/components/common/CodeBlock';
import { cn } from '@/lib/utils';
import { slugify } from '@/lib/markdown';

/** Inline formatting: **bold**, `code`, [links](url). */
function inline(text: string, keyPrefix = ''): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*)|(`[^`]+`)|(\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const token = m[0];
    if (token.startsWith('**')) {
      nodes.push(
        <strong key={`${keyPrefix}b${i}`} className="font-semibold text-fg">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`')) {
      nodes.push(
        <code key={`${keyPrefix}c${i}`} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em] text-brand">
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      const label = token.slice(1, token.indexOf(']'));
      const url = token.slice(token.indexOf('(') + 1, -1);
      nodes.push(
        <a key={`${keyPrefix}l${i}`} href={url} className="text-brand underline underline-offset-2" target="_blank" rel="noreferrer">
          {label}
        </a>,
      );
    }
    last = m.index + token.length;
    i += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/** Minimal GitHub-flavoured Markdown renderer — no runtime dependencies. */
export function Markdown({ source, className }: { source: string; className?: string }) {
  const lines = source.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim() || 'text';
      const buf: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(
        <CodeBlock key={key++} code={buf.join('\n')} lang={lang as 'bash'} className="my-4" maxHeight="24rem" />,
      );
      continue;
    }

    // Headings
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      const id = slugify(text);
      const cls = {
        1: 'mt-2 mb-4 text-2xl font-semibold tracking-tight',
        2: 'mt-8 mb-3 text-lg font-semibold tracking-tight',
        3: 'mt-6 mb-2 text-base font-semibold',
      }[level];
      const Tag = (`h${level}` as unknown) as 'h1';
      blocks.push(
        <Tag key={key++} id={id} className={cn(cls, 'scroll-mt-24 text-fg')}>
          {inline(text, `h${key}`)}
        </Tag>,
      );
      i += 1;
      continue;
    }

    // Table
    if (line.trim().startsWith('|') && lines[i + 1]?.includes('---')) {
      const header = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div key={key++} className="my-4 overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left">
              <tr>
                {header.map((h, hi) => (
                  <th key={hi} className="px-3 py-2 font-medium text-fg">
                    {inline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className="border-t border-border">
                  {r.map((c, ci) => (
                    <td key={ci} className="px-3 py-2 text-muted">
                      {inline(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('>')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        buf.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote key={key++} className="my-4 border-l-2 border-brand/50 bg-brand/5 py-2 pl-4 text-sm text-muted">
          {inline(buf.join(' '))}
        </blockquote>,
      );
      continue;
    }

    // Lists (ordered / unordered)
    if (/^\s*(?:[-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items: string[] = [];
      while (i < lines.length && /^\s*(?:[-*]|\d+\.)\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*(?:[-*]|\d+\.)\s+/, ''));
        i += 1;
      }
      const List = ordered ? 'ol' : 'ul';
      blocks.push(
        <List key={key++} className={cn('my-3 space-y-1 pl-5 text-sm text-muted', ordered ? 'list-decimal' : 'list-disc')}>
          {items.map((it, ii) => (
            <li key={ii}>{inline(it)}</li>
          ))}
        </List>,
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Paragraph
    const buf: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|\s*[-*]\s|\s*\d+\.\s|\s*>|\s*\||\s*```)/.test(lines[i])) {
      buf.push(lines[i]);
      i += 1;
    }
    blocks.push(
      <p key={key++} className="my-3 text-sm leading-relaxed text-muted">
        {inline(buf.join(' '))}
      </p>,
    );
  }

  return <div className={cn('prose-t3', className)}>{blocks.map((b, bi) => <Fragment key={bi}>{b}</Fragment>)}</div>;
}

function splitRow(row: string) {
  return row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}
