'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react'
import { ApiError } from '@/lib/api'
import { dashboardPathByRole, isUserRole, useAuth } from '@/lib/auth'

const inputBaseClass = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-700 focus:ring-2 focus:ring-blue-100'
const inputClass = `mt-2 ${inputBaseClass}`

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
  const [showPassword, setShowPassword] = useState(false)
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
      <div>
        <label className="block text-sm font-medium text-slate-700" htmlFor="login-password">Password</label>
        <div className="relative mt-2" style={{ position: 'relative' }}>
          <input
            autoComplete="current-password"
            className={`${inputBaseClass} pr-11`}
            id="login-password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Masukkan password"
            required
            style={{ paddingRight: '2.75rem' }}
            type={showPassword ? 'text' : 'password'}
            value={password}
          />
          <button
            aria-controls="login-password"
            aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
            aria-pressed={showPassword}
            className="absolute inset-y-1 right-1 flex w-9 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30"
            onClick={() => setShowPassword((prev) => !prev)}
            style={{ position: 'absolute', top: '4px', bottom: '4px', right: '4px', width: '2.25rem' }}
            title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
            type="button"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" className="size-[18px]" />
            ) : (
              <Eye aria-hidden="true" className="size-[18px]" />
            )}
          </button>
        </div>
      </div>
      {error && <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
      <button className="min-h-11 w-full rounded-full bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60" disabled={loading} type="submit">
        {loading ? 'Menghubungkan…' : 'Masuk'}
      </button>
    </form>
  )
}
