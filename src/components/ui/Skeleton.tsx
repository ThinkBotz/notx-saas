import React from 'react';

export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-lg bg-[var(--bg-surface-subtle)] ${className}`}
  />
);

export const SkeletonCard: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`rounded-2xl p-4 sm:p-5 bg-[var(--bg-surface)] border border-[var(--border-default)] space-y-3 ${className}`}
  >
    <div className="flex items-center justify-between gap-3">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-8 rounded-xl" />
    </div>
    <Skeleton className="h-6 w-3/4" />
    <Skeleton className="h-3.5 w-full" />
    <Skeleton className="h-3.5 w-2/3" />
  </div>
);

export const SkeletonTable: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div
    aria-hidden="true"
    className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] overflow-hidden"
  >
    <div className="px-4 py-3 bg-[var(--bg-surface-subtle)] border-b border-[var(--border-default)] flex gap-4">
      <Skeleton className="h-3.5 w-28" />
      <Skeleton className="h-3.5 w-20" />
      <Skeleton className="h-3.5 w-24 ml-auto" />
    </div>
    <div className="divide-y divide-[var(--border-subtle)]">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-4 py-3.5 flex items-center gap-4">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-6 w-16 rounded-full ml-auto" />
        </div>
      ))}
    </div>
  </div>
);
