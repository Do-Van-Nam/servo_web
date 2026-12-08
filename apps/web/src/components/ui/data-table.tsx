'use client';

import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { type CSSProperties, type ReactNode, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { EmptyState, LoadMore, Skeleton } from './feedback';

export interface DataTableColumn<T> {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** CSS grid track, e.g. `52px`, `minmax(0,2fr)`. Defaults to `minmax(0,1fr)`. */
  width?: string;
  align?: 'start' | 'end';
  /** Enables client-side sorting on this column. */
  sortValue?: (row: T) => string | number;
  /** Accessible header text when `header` is not plain text (e.g. empty image column). */
  srHeader?: string;
}

export type SortState = { id: string; direction: 'asc' | 'desc' } | null;

export interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  /** Accessible table name. */
  label: string;
  /** Min width before horizontal scrolling kicks in (design: 720–760px). */
  minWidth?: number;
  toolbar?: ReactNode;
  loading?: boolean;
  empty?: ReactNode;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  loadMoreLabel?: string;
  sortLabels?: { ascending: string; descending: string };
  initialSort?: SortState;
  className?: string;
}

const SKELETON_ROWS = 5;

/**
 * Grid table matching the admin lists: uppercase header, 1px row separators, horizontal
 * scroll on narrow screens. Sorting is client-side over the loaded rows; pagination is
 * cursor based ("load more"). Uses ARIA table roles on a CSS grid.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  label,
  minWidth = 720,
  toolbar,
  loading = false,
  empty,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  loadMoreLabel = '',
  sortLabels,
  initialSort = null,
  className,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState>(initialSort);
  const template: CSSProperties = {
    gridTemplateColumns: columns.map((c) => c.width ?? 'minmax(0,1fr)').join(' '),
    minWidth,
  };

  const sorted = useMemo(() => {
    const column = sort ? columns.find((c) => c.id === sort.id) : undefined;
    const getValue = column?.sortValue;
    if (!sort || !getValue) return rows;
    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const av = getValue(a);
      const bv = getValue(b);
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * factor;
      return String(av).localeCompare(String(bv)) * factor;
    });
  }, [rows, sort, columns]);

  const toggleSort = (id: string) => {
    setSort((current) =>
      current?.id !== id
        ? { id, direction: 'asc' }
        : current.direction === 'asc'
          ? { id, direction: 'desc' }
          : null,
    );
  };

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {toolbar}
      <div className="relative overflow-x-auto rounded-card bg-surface-1 px-5 py-2">
        <div role="table" aria-label={label} aria-busy={loading || undefined}>
          <div role="rowgroup">
            <div
              role="row"
              style={template}
              className="grid items-center gap-3.5 border-b border-surface-3 py-3 text-caption font-semibold uppercase tracking-label text-secondary"
            >
              {columns.map((column) => {
                const active = sort?.id === column.id ? sort.direction : null;
                return (
                  <div
                    key={column.id}
                    role="columnheader"
                    aria-sort={
                      active === 'asc' ? 'ascending' : active === 'desc' ? 'descending' : undefined
                    }
                    className={cn(column.align === 'end' && 'text-right')}
                  >
                    {column.sortValue ? (
                      <button
                        type="button"
                        onClick={() => {
                          toggleSort(column.id);
                        }}
                        className={cn(
                          'focus-ring inline-flex items-center gap-1 rounded-xs uppercase tracking-label',
                          active && 'text-primary',
                        )}
                        aria-label={
                          sortLabels
                            ? `${column.srHeader ?? (typeof column.header === 'string' ? column.header : column.id)} — ${active === 'asc' ? sortLabels.descending : sortLabels.ascending}`
                            : undefined
                        }
                      >
                        {column.header}
                        {active === 'asc' ? (
                          <ArrowUp aria-hidden className="size-3.5" />
                        ) : active === 'desc' ? (
                          <ArrowDown aria-hidden className="size-3.5" />
                        ) : (
                          <ArrowUpDown aria-hidden className="size-3.5 opacity-50" />
                        )}
                      </button>
                    ) : (
                      <>
                        {column.header}
                        {column.srHeader ? (
                          <span className="sr-only">{column.srHeader}</span>
                        ) : null}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div role="rowgroup">
            {loading
              ? Array.from({ length: SKELETON_ROWS }, (_, i) => (
                  <div
                    key={i}
                    role="row"
                    style={template}
                    className="grid items-center gap-3.5 border-b border-surface-2 py-3 last:border-b-0"
                  >
                    {columns.map((column) => (
                      <div key={column.id} role="cell">
                        <Skeleton className="h-5 w-3/4" />
                      </div>
                    ))}
                  </div>
                ))
              : sorted.map((row) => (
                  <div
                    key={rowKey(row)}
                    role="row"
                    style={template}
                    className="grid items-center gap-3.5 border-b border-surface-2 py-3 last:border-b-0"
                  >
                    {columns.map((column) => (
                      <div
                        key={column.id}
                        role="cell"
                        className={cn(
                          'min-w-0',
                          column.align === 'end' && 'flex justify-end text-right',
                        )}
                      >
                        {column.cell(row)}
                      </div>
                    ))}
                  </div>
                ))}
          </div>
        </div>
        {!loading && rows.length === 0 ? (
          <EmptyState variant="plain" title={empty ?? null} />
        ) : null}
      </div>
      {onLoadMore ? (
        <LoadMore
          hasMore={hasMore}
          loading={loadingMore}
          onLoadMore={onLoadMore}
          label={loadMoreLabel}
        />
      ) : null}
    </div>
  );
}
