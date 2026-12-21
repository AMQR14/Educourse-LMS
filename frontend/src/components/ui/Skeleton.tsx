import type { ReactNode } from 'react'

export function SkeletonBlock({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded bg-slate-200 motion-reduce:animate-none ${className}`.trim()}
    />
  )
}

export function LoadingSkeleton({
  children,
  className = '',
  label,
}: {
  children: ReactNode
  className?: string
  label: string
}) {
  return (
    <div aria-busy="true" aria-live="polite" role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={className}>{children}</div>
    </div>
  )
}

export function CardGridSkeleton({
  count = 3,
  cardClassName = 'rounded-lg border border-slate-200 bg-white p-4 shadow-sm',
  className = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3',
  compact = false,
  label = 'Memuat data',
}: {
  count?: number
  cardClassName?: string
  className?: string
  compact?: boolean
  label?: string
}) {
  return (
    <LoadingSkeleton className={className} label={label}>
      {Array.from({ length: count }, (_, index) => (
          <article className={`flex flex-col ${cardClassName}`} key={index}>
            {compact ? (
              <div className="flex items-start gap-3">
                <SkeletonBlock className="size-10 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1">
                  <SkeletonBlock className="h-4 w-2/3" />
                  <SkeletonBlock className="mt-3 h-3 w-full" />
                  <SkeletonBlock className="mt-2 h-3 w-1/2" />
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <SkeletonBlock className="size-10 rounded-lg" />
                  <SkeletonBlock className="h-5 w-20 rounded-full" />
                </div>
                <SkeletonBlock className="mt-5 h-5 w-2/3" />
                <SkeletonBlock className="mt-3 h-3.5 w-full" />
                <SkeletonBlock className="mt-2 h-3.5 w-4/5" />
                <SkeletonBlock className="mt-3 h-9 w-28 rounded-md" />
              </>
            )}
          </article>
      ))}
    </LoadingSkeleton>
  )
}

export function TableSkeleton({
  rows = 5,
  columns = 5,
  label = 'Memuat tabel',
}: {
  rows?: number
  columns?: number
  label?: string
}) {
  return (
    <LoadingSkeleton className="overflow-hidden rounded-lg border border-slate-200 bg-white" label={label}>
      <div className="grid grid-cols-5 gap-4 border-b border-slate-200 bg-slate-50 px-4 py-3">
        {Array.from({ length: columns }, (_, colIndex) => (
          <SkeletonBlock className="h-4 w-20" key={colIndex} />
        ))}
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }, (_, rowIndex) => (
          <div className="grid grid-cols-5 gap-4 px-4 py-3.5" key={rowIndex}>
            {Array.from({ length: columns }, (_, colIndex) => (
              <SkeletonBlock className="h-4 w-full" key={colIndex} />
            ))}
          </div>
        ))}
      </div>
    </LoadingSkeleton>
  )
}
