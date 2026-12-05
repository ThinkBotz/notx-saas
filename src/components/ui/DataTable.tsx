import React from 'react';
import { SkeletonTable } from './Skeleton';
import { EmptyState } from './EmptyState';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  className?: string;
  render: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  keyExtractor: (row: T, index: number) => string;
  /** Custom mobile card renderer (< 768px). If omitted, renders labeled key-value rows inside cards. */
  renderMobileCard?: (row: T, index: number) => React.ReactNode;
  onRowClick?: (row: T) => void;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ReactNode;
  emptyAction?: React.ReactNode;
  className?: string;
}

/**
 * Responsive data presentation: full structured table on >= 768px and clean stacked cards on mobile.
 */
export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  renderMobileCard,
  onRowClick,
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription,
  emptyIcon,
  emptyAction,
  className = '',
}: DataTableProps<T>) {
  if (loading) {
    return <SkeletonTable rows={5} />;
  }

  if (data.length === 0) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className={className}>
      {/* Mobile card list (< 768px) */}
      <div className="md:hidden space-y-2.5">
        {data.map((row, idx) => {
          const key = keyExtractor(row, idx);
          if (renderMobileCard) {
            return <React.Fragment key={key}>{renderMobileCard(row, idx)}</React.Fragment>;
          }
          return (
            <div
              key={key}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={[
                'rounded-2xl p-4 bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-xs)] space-y-2',
                onRowClick ? 'cursor-pointer active:scale-[0.99] transition-transform' : '',
              ].join(' ')}
            >
              {columns.map((col) => (
                <div key={col.key} className="flex items-start justify-between gap-3 text-xs">
                  <span className="font-medium text-[var(--text-secondary)] shrink-0">
                    {col.header}
                  </span>
                  <div className="text-right text-[var(--text-primary)] min-w-0">
                    {col.render(row)}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Desktop table (>= 768px) */}
      <div className="hidden md:block rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-xs)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--bg-surface-subtle)] border-b border-[var(--border-default)]">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={[
                      'px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap',
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                        ? 'text-center'
                        : 'text-left',
                      col.className || '',
                    ].join(' ')}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {data.map((row, idx) => (
                <tr
                  key={keyExtractor(row, idx)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={[
                    'transition-colors',
                    onRowClick
                      ? 'cursor-pointer hover:bg-[var(--bg-surface-subtle)]'
                      : 'hover:bg-[var(--bg-surface-subtle)]/50',
                  ].join(' ')}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={[
                        'px-4 py-3 text-xs sm:text-sm text-[var(--text-primary)]',
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                          ? 'text-center'
                          : 'text-left',
                        col.className || '',
                      ].join(' ')}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
