import { CircleUserRound } from 'lucide-react'

type TopbarProps = {
  title: string
  accountLabel?: string
}

// Topbar hanya menampilkan judul halaman dan status akun yang disediakan pemanggil.
export default function Topbar({ title, accountLabel = 'Akun belum tersambung' }: TopbarProps) {
  return (
    <header className="flex min-h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 pl-[4.75rem] sm:px-8 sm:pl-[4.75rem] md:px-8">
      <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">{title}</h1>
      <div aria-label="Informasi akun" className="flex min-w-0 items-center gap-2 text-sm text-slate-600" role="group">
        <CircleUserRound aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-500" />
        <span className="max-w-44 truncate sm:max-w-none">{accountLabel}</span>
      </div>
    </header>
  )
}
