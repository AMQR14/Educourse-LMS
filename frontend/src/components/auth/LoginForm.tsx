'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ApiError } from '@/lib/api'
import { dashboardPathByRole, isUserRole, useAuth } from '@/lib/auth'

const inputClass = 'mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-700 focus:ring-2 focus:ring-blue-100'

function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 422) {
    return 'Email atau password tidak sesuai. Periksa kembali kredensial yang diberikan Admin.'
  }
  return error instanceof Error ? error.message : 'Login belum berhasil. Silakan coba lagi.'
}

export default function LoginForm() {
  const router = useRouter()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setError(null)

    const normalizedEmail = email.trim()
    if (!normalizedEmail || !password) {
      setError('Email dan password wajib diisi.')
      return
    }

    setLoading(true)
    try {
      const user = await login(normalizedEmail, password)
      if (!isUserRole(user.role)) {
        setError('Role akun tidak dikenali. Hubungi Admin untuk memeriksa akun.')
        return
      }
      router.replace(dashboardPathByRole[user.role])
    } catch (requestError) {
      setError(loginErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
      <label className="block text-sm font-medium text-slate-700" htmlFor="login-email">Email
        <input autoComplete="email" className={inputClass} id="login-email" name="email" onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" required type="email" value={email} />
      </label>
      <label className="block text-sm font-medium text-slate-700" htmlFor="login-password">Password
        <input autoComplete="current-password" className={inputClass} id="login-password" name="password" onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan password" required type="password" value={password} />
      </label>
      {error && <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
      <button className="min-h-11 w-full rounded-full bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60" disabled={loading} type="submit">
        {loading ? 'Menghubungkan…' : 'Masuk'}
      </button>
    </form>
  )
}
