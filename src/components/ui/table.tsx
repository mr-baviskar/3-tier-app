import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

/** Scroll container: a wide table scrolls inside itself, never the page. */
export function TableWrap({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('scroll-x -mx-4 px-4 md:mx-0 md:px-0', className)} {...props} />;
}

export function Table({ className, ...props }: HTMLAttributes<HTMLTableElement>) {
  return <table className={cn('w-full border-collapse text-sm', className)} {...props} />;
}

export function THead({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn('text-left text-xs uppercase tracking-wide text-muted', className)} {...props} />;
}

export function TBody({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-border', className)} {...props} />;
}

export function TR({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn('transition duration-fast hover:bg-surface-2/60', className)} {...props} />;
}

export function TH({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={cn('whitespace-nowrap px-3 py-2.5 font-medium', className)} {...props} />;
}

export function TD({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-3 py-3 align-middle', className)} {...props} />;
}

export interface Column<T> {
  key: string;
  header: ReactNode;
  /** Cell renderer for the desktop table. */
  cell: (row: T) => ReactNode;
  className?: string;
  /** Hide this column in the mobile card view. */
  hideOnMobile?: boolean;
}

/**
 * A table that becomes a stack of cards below `md`. The same column
 * definitions drive both layouts, so they can never drift apart — and a wide
 * table can never introduce horizontal page scroll on a phone.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  empty,
  className,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  caption?: string;
  empty?: ReactNode;
  className?: string;
}) {
  if (rows.length === 0 && empty) return <>{empty}</>;

  return (
    <div className={className}>
      {/* Desktop: real table inside its own scroller. */}
      <TableWrap className="hidden md:block">
        <Table>
          {caption && <caption className="sr-only">{caption}</caption>}
          <THead>
            <TR>
              {columns.map((c) => (
                <TH key={c.key} className={c.className}>
                  {c.header}
                </TH>
              ))}
            </TR>
          </THead>
          <TBody>
            {rows.map((row, i) => (
              <TR key={rowKey(row, i)}>
                {columns.map((c) => (
                  <TD key={c.key} className={c.className}>
                    {c.cell(row)}
                  </TD>
                ))}
              </TR>
            ))}
          </TBody>
        </Table>
      </TableWrap>

      {/* Mobile: one card per row, labelled from the column headers. */}
      <ul className="space-y-3 md:hidden">
        {rows.map((row, i) => (
          <li key={rowKey(row, i)} className="rounded-lg border border-border bg-surface p-4 shadow-card">
            <dl className="space-y-2">
              {columns
                .filter((c) => !c.hideOnMobile)
                .map((c) => (
                  <div key={c.key} className="flex items-start justify-between gap-4">
                    <dt className="text-xs uppercase tracking-wide text-muted">{c.header}</dt>
                    <dd className={cn('min-w-0 text-right text-sm text-fg', c.className)}>{c.cell(row)}</dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
