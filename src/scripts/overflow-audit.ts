/**
 * Dev-only layout audit helper.
 *
 * A "temporary dev script", as requested in the redesign brief, that finds:
 *   1. elements whose right edge is wider than the viewport (horizontal
 *      overflow), and
 *   2. elements that touch the viewport's inline edges (0px gutter).
 *
 * It is never bundled into production — `main.tsx` imports it behind
 * `import.meta.env.DEV`, and it only attaches a helper to `window`.
 *
 * Usage (dev server, any route, any screen width):
 *   window.__auditOverflow()            // audit the current view
 *   window.__auditOverflow({ ignore })  // add extra CSS selectors to skip
 *
 * The global reset sets `overflow-x: clip` on <html>/<body>, so page-level
 * horizontal scroll is masked. This walks the DOM directly instead, which is
 * why it surfaces the edge-touching elements that a naive scroll check misses.
 */

export interface OverflowReport {
  viewportWidth: number;
  /** Elements whose right edge extends past the viewport. */
  overflowing: { selector: string; left: number; right: number; width: number }[];
  /** Elements flush to the left/right viewport edge (0px gutter). */
  edgeTouching: { selector: string; side: 'left' | 'right'; selectorText: string }[];
}

/** Build a short, stable-ish selector for an element (id, then tag.classes). */
function describe(el: Element): string {
  const id = el.id ? `#${el.id}` : '';
  const cls = typeof el.className === 'string' && el.className
    ? `.${el.className.trim().split(/\s+/).slice(0, 3).join('.')}`
    : '';
  const data = (el as HTMLElement).dataset?.testid ? `[data-testid=${(el as HTMLElement).dataset.testid}]` : '';
  return `${el.tagName.toLowerCase()}${id}${data}${cls}`;
}

const DEFAULT_IGNORE = ['html', 'body', '#root', '[data-audit-ignore]'];

export function auditOverflow(options?: { ignore?: string[] }): OverflowReport {
  const viewportWidth = document.documentElement.clientWidth;
  const ignore = [...DEFAULT_IGNORE, ...(options?.ignore ?? [])].join(',');

  const overflowing: OverflowReport['overflowing'] = [];
  const edgeTouching: OverflowReport['edgeTouching'] = [];

  document.querySelectorAll<HTMLElement>('*').forEach((el) => {
    if (el.matches(ignore)) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    if (rect.right - viewportWidth > 1) {
      overflowing.push({
        selector: describe(el),
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
      });
    }

    const style = getComputedStyle(el);
    // Only flag elements that actually render a box at the very edge.
    const hasContent = style.visibility !== 'hidden' && style.display !== 'none';
    if (!hasContent) return;
    if (rect.left <= 0.5) edgeTouching.push({ selector: describe(el), side: 'left', selectorText: describe(el) });
    if (viewportWidth - rect.right <= 0.5) {
      edgeTouching.push({ selector: describe(el), side: 'right', selectorText: describe(el) });
    }
  });

  const report: OverflowReport = { viewportWidth, overflowing, edgeTouching };

  // eslint-disable-next-line no-console
  console.groupCollapsed(
    `[overflow-audit] viewport ${viewportWidth}px — ${overflowing.length} overflowing, ${edgeTouching.length} edge-touching`,
  );
  if (overflowing.length) console.table(overflowing);
  if (edgeTouching.length) console.table(edgeTouching);
  console.groupEnd();

  return report;
}

declare global {
  interface Window {
    __auditOverflow?: typeof auditOverflow;
  }
}

if (typeof window !== 'undefined' && import.meta.env.DEV) {
  window.__auditOverflow = auditOverflow;
}
