import type { ComponentPropsWithoutRef, ReactNode } from 'react'

type CardProps = Omit<ComponentPropsWithoutRef<'section'>, 'children'> & {
  children: ReactNode
  title?: string
  description?: string
  headerAction?: ReactNode
}

// Card menyediakan satu permukaan netral; header hanya muncul ketika judul, deskripsi, atau aksi diberikan.
export default function Card({
  children,
  className = '',
  description,
  headerAction,
  title,
  ...sectionProps
}: CardProps) {
  const hasHeader = Boolean(title || description || headerAction)

  return (
    <section
      className={`overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm ${className}`.trim()}
      {...sectionProps}
    >
      {hasHeader && (
        <header className="flex flex-col gap-3 border-b border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
            {description && <p className="mt-1 text-sm leading-5 text-slate-600">{description}</p>}
          </div>
          {headerAction}
        </header>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}
