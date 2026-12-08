'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { dashboardPathByRole, isUserRole, useAuth, type UserRole } from '@/lib/auth'

export default function RequireRole({ role, children }: { role: UserRole; children: ReactNode }) {
  const router = useRouter()
  const { user, status, error, refreshSession } = useAuth()

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login')
    if (status === 'authenticated' && user && isUserRole(user.role) && user.role !== role) {
      router.replace(dashboardPathByRole[user.role])
    }
  }, [role, router, status, user])

  if (status === 'checking') {
    return <main className="grid min-h-screen place-items-center p-6 text-sm text-slate-600">Memeriksa sesi…</main>
  }

  if (status === 'error') {
    return (
      <main className="grid min-h-screen place-items-center p-6">
        <section aria-live="polite" className="max-w-md rounded-xl border border-amber-200 bg-white p-6 text-center shadow-sm">
          <h1 className="font-semibold text-slate-900">Sesi belum dapat diperiksa</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <button className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white" onClick={() => void refreshSession()} type="button">
            Coba lagi
          </button>
        </section>
      </main>
    )
  }

  if (!user) return null

  if (!isUserRole(user.role)) {
    return <main className="grid min-h-screen place-items-center p-6 text-center text-sm text-slate-700">Role akun tidak dikenali. Hubungi Admin untuk memeriksa akun.</main>
  }

  if (user.role !== role) return null

  return children
}
