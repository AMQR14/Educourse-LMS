'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CircleUserRound, LogOut } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import ProfileAvatar from '@/components/auth/ProfileAvatar'
import { SkeletonBlock } from '@/components/ui/Skeleton'

type TopbarProps = {
  title: string
  accountLabel?: string
}

export default function Topbar({ title, accountLabel }: TopbarProps) {
  const router = useRouter()
  const { user, logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const displayedAccount = accountLabel ?? user?.nama ?? user?.email ?? 'Memuat akun'
  const profileHref = user?.role === 'guru' ? '/guru/profil' : user?.role === 'siswa' ? '/siswa/profil' : null

  async function handleLogout() {
    setLogoutError(null)
    setLoggingOut(true)
    try {
      await logout()
      router.replace('/login')
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Logout belum berhasil. Silakan coba lagi.')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <>
      <header className="flex h-16 min-h-16 min-w-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 pl-[4.75rem] sm:px-8 sm:pl-[4.75rem] md:px-8">
        <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">{title}</h1>
        <div className="flex min-w-0 items-center gap-3">
          {profileHref ? (
            <Link
              aria-label="Buka halaman profil"
              className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1 text-sm text-slate-700 transition hover:bg-slate-100"
              href={profileHref}
            >
              <ProfileAvatar name={user?.nama} profilePicture={user?.profile_picture} size="sm" />
              <span className="max-w-32 truncate font-medium sm:max-w-none">{displayedAccount}</span>
            </Link>
          ) : (
            <div aria-label="Informasi akun" className="flex min-w-0 items-center gap-2 text-sm text-slate-600" role="group">
              <CircleUserRound aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-500" />
              {accountLabel || user ? <span className="max-w-32 truncate sm:max-w-none">{displayedAccount}</span> : <SkeletonBlock className="h-4 w-24" />}
            </div>
          )}
          <button aria-label="Keluar dari akun" className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60" disabled={loggingOut} onClick={handleLogout} type="button">
            <LogOut aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">{loggingOut ? 'Keluar…' : 'Keluar'}</span>
          </button>
        </div>
      </header>
      {logoutError && <p aria-live="polite" className="border-b border-red-200 bg-red-50 px-5 py-2 text-right text-sm text-red-800" role="alert">{logoutError}</p>}
    </>
  )
}
