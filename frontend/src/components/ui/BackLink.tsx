import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'

const className = 'group inline-flex min-h-10 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700'

function ArrowIcon() {
  return <span className="grid size-6 place-items-center rounded-full bg-slate-100 text-teal-800 transition group-hover:bg-white"><ArrowLeft aria-hidden="true" className="size-4 transition-transform group-hover:-translate-x-0.5" /></span>
}

export function BackLink({ href, children, className: extraClass = '' }: { href: string; children: ReactNode; className?: string }) {
  return <Link className={`${className} ${extraClass}`.trim()} href={href}><ArrowIcon />{children}</Link>
}

export function BackButton({ onClick, children, className: extraClass = '' }: { onClick: () => void; children: ReactNode; className?: string }) {
  return <button className={`${className} ${extraClass}`.trim()} onClick={onClick} type="button"><ArrowIcon />{children}</button>
}
