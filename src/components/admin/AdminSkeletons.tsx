import { cn } from '@/lib/utils/cn';

interface SkeletonProps {
  className?: string;
}

export function SkeletonBar({ className }: SkeletonProps) {
  return <div className={cn('skeleton-shimmer rounded-md', className)} aria-hidden="true" />;
}

export function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading overview">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-lg border border-brand-border bg-brand-surface p-5 space-y-3"
          >
            <SkeletonBar className="h-3.5 w-24" />
            <SkeletonBar className="h-7 w-16" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, col) => (
          <div
            key={col}
            className="rounded-lg border border-brand-border bg-brand-surface"
          >
            <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
              <SkeletonBar className="h-4 w-36" />
              <SkeletonBar className="h-3.5 w-20" />
            </div>
            <div className="divide-y divide-brand-border">
              {Array.from({ length: 5 }).map((_, row) => (
                <div key={row} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="space-y-2 flex-1">
                    <SkeletonBar className="h-3.5 w-40" />
                    <SkeletonBar className="h-3 w-24" />
                  </div>
                  <SkeletonBar className="h-5 w-20 rounded-sm" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TableRowsSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  const widths = ['w-40', 'w-20', 'w-24', 'w-28', 'w-16'];
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} aria-hidden="true">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className="px-4 py-3.5">
              <SkeletonBar
                className={cn(
                  'h-4',
                  widths[(r + c) % widths.length],
                  c === cols - 1 && 'ml-auto'
                )}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function DetailPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading details">
      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="rounded-lg border border-brand-border bg-brand-surface p-5 space-y-4"
          >
            <SkeletonBar className="h-3.5 w-32" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <SkeletonBar className="h-3 w-16" />
                <SkeletonBar className="h-4 w-36" />
              </div>
              <div className="space-y-1.5">
                <SkeletonBar className="h-3 w-16" />
                <SkeletonBar className="h-4 w-44" />
              </div>
              <div className="space-y-1.5">
                <SkeletonBar className="h-3 w-16" />
                <SkeletonBar className="h-4 w-28" />
              </div>
              <div className="space-y-1.5">
                <SkeletonBar className="h-3 w-16" />
                <SkeletonBar className="h-4 w-32" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-brand-border bg-brand-surface p-5 space-y-3">
        <SkeletonBar className="h-3.5 w-36" />
        <div className="flex flex-wrap gap-2">
          <SkeletonBar className="h-7 w-36" />
          <SkeletonBar className="h-7 w-32" />
          <SkeletonBar className="h-7 w-40" />
        </div>
      </div>

      <div className="rounded-lg border border-brand-border bg-brand-surface p-5 space-y-3">
        <SkeletonBar className="h-3.5 w-40" />
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="rounded-md border border-brand-border bg-brand-bg p-4 space-y-2"
          >
            <SkeletonBar className="h-4 w-48" />
            <SkeletonBar className="h-3 w-64" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ShellAuthSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Verifying session">
      <div className="space-y-2">
        <SkeletonBar className="h-7 w-56" />
        <SkeletonBar className="h-4 w-80 max-w-full" />
      </div>
      <OverviewSkeleton />
    </div>
  );
}
