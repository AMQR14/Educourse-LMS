'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import logo from '@/assets/logo-educourse.webp'
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileQuestion,
  LayoutDashboard,
  Menu,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react'

// Nama ikon berupa string agar konfigurasi menu tetap bisa dikirim dari Server Component.
export type SidebarIconName = 'dashboard' | 'classes' | 'materials' | 'tasks' | 'exams' | 'users' | 'profile'

// Item tanpa href atau dengan disabled=true tampil sebagai menu rencana, bukan tautan palsu.
export type SidebarItem = {
  label: string
  icon: SidebarIconName
  href?: string
  disabled?: boolean
  statusLabel?: string
}

type SidebarProps = {
  items: SidebarItem[]
}

const iconByName: Record<SidebarIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  classes: UsersRound,
  materials: BookOpen,
  tasks: ClipboardCheck,
  exams: FileQuestion,
  users: UsersRound,
  profile: UserRound,
}

type NavigationProps = {
  items: SidebarItem[]
  currentPath: string
  onNavigate?: () => void
  onClose?: () => void
}

// Isi navigasi dipisah agar tampilan desktop dan panel mobile memakai daftar menu yang sama.
function SidebarNavigation({ items, currentPath, onNavigate, onClose }: NavigationProps) {
  return (
    <>
      <div className="flex h-20 items-center justify-between border-b border-white/15 px-5">
        <Link aria-label="EduCourse, kembali ke beranda" className="flex min-h-12 min-w-0 flex-1 items-center rounded-lg bg-white px-2 py-1" href="/">
          <Image alt="EduCourse" className="max-h-10 w-full object-contain" src={logo} />
        </Link>
        {onClose && (
          <button
            aria-label="Tutup navigasi"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 px-3 py-6">
        <p className="px-3 pb-3 text-xs font-semibold uppercase tracking-wider text-white/85">Menu</p>
        <ul className="space-y-1">
          {items.map((item) => {
            const Icon = iconByName[item.icon]
            const isAvailable = Boolean(item.href) && !item.disabled
            const isActive = isAvailable && currentPath === item.href
            const itemClassName = `flex min-h-11 w-full items-center gap-3 rounded-tr-lg rounded-br-lg px-3 text-left text-sm transition-colors ${
              isActive
                ? 'border-l-[5px] border-l-amber-400 bg-white/12 font-semibold text-white'
                : isAvailable
                  ? 'text-white/85 hover:bg-white/8 hover:text-white'
                  : 'cursor-not-allowed text-white/55'
            }`

            return (
              <li key={item.label}>
                {item.href && !item.disabled ? (
                  <Link
                    aria-current={isActive ? 'page' : undefined}
                    className={itemClassName}
                    href={item.href}
                    onClick={onNavigate}
                  >
                    <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                    <span className="flex-1">{item.label}</span>
                  </Link>
                ) : (
                  <div aria-disabled="true" className={itemClassName}>
                    <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      {item.statusLabel ?? 'Segera'}
                    </span>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="space-y-4 border-t border-white/15 px-4 py-4">
        <div className="support-card flex items-center gap-3">
          <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-amber-400 font-extrabold text-amber-900">?</span>
          <div className="min-w-0"><p className="support-card-title">Butuh bantuan?</p><p className="support-card-copy">Hubungi admin sekolah</p></div>
        </div>
        <p className="text-xs leading-5 text-white/75">Antarmuka pratinjau · belum memakai data akun</p>
      </div>
    </>
  )
}

// Sidebar menjaga navigasi konsisten di layar lebar dan menyediakan drawer untuk layar kecil.
export default function Sidebar({ items }: SidebarProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const pathname = usePathname() ?? '/'

  return (
    <>
      <button
        aria-controls="mobile-sidebar"
        aria-expanded={isMobileOpen}
        aria-label={isMobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
        className="fixed left-4 top-4 z-30 grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm md:hidden"
        onClick={() => setIsMobileOpen((isOpen) => !isOpen)}
        type="button"
      >
        <Menu aria-hidden="true" className="h-5 w-5" />
      </button>

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-blue-900 text-white md:flex">
        <SidebarNavigation currentPath={pathname} items={items} />
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            aria-label="Tutup menu navigasi"
            className="absolute inset-0 h-full w-full bg-black/35"
            onClick={() => setIsMobileOpen(false)}
            type="button"
          />
          <aside
            aria-label="Menu navigasi mobile"
            className="relative flex h-full w-[min(18rem,calc(100%-2.5rem))] flex-col bg-blue-900 text-white shadow-xl"
            id="mobile-sidebar"
          >
            <SidebarNavigation
              currentPath={pathname}
              items={items}
              onClose={() => setIsMobileOpen(false)}
              onNavigate={() => setIsMobileOpen(false)}
            />
          </aside>
        </div>
      )}
    </>
  )
}
