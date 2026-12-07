import Link from 'next/link'

// Identitas MYLMS digunakan bersama pada halaman publik.
export default function Brand() {
  return (
    <Link aria-label="MYLMS, kembali ke Welcome" className="inline-flex items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700" href="/">
      <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-blue-700 text-lg font-bold tracking-tight text-white">M</span>
      <span className="text-lg font-bold tracking-tight text-slate-900">MYLMS</span>
    </Link>
  )
}
