import Link from 'next/link'
import AuthNotice from '@/components/auth/AuthNotice'
import Brand from '@/components/auth/Brand'

const inputClass = 'mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-700 focus:ring-2 focus:ring-blue-100'

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-8 sm:px-8">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Brand />
        <Link className="text-sm font-medium text-slate-600 hover:text-blue-700" href="/">Kembali ke Welcome</Link>
      </div>
      <section aria-labelledby="login-title" className="mx-auto mt-12 w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:mt-16 sm:p-8">
        <p className="text-sm font-semibold text-blue-700">MYLMS · My Learning Management System</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900" id="login-title">Masuk</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Gunakan kredensial yang diberikan Admin. Akun Siswa dibuat oleh Admin.</p>
        <div className="mt-7 space-y-5">
          <label className="block text-sm font-medium text-slate-700" htmlFor="login-email">Email
            <input autoComplete="email" className={inputClass} id="login-email" name="email" placeholder="nama@email.com" type="email" />
          </label>
          <label className="block text-sm font-medium text-slate-700" htmlFor="login-password">Password
            <input autoComplete="current-password" className={inputClass} id="login-password" name="password" placeholder="Masukkan password" type="password" />
          </label>
          <button className="min-h-11 w-full cursor-not-allowed rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white opacity-70" disabled type="button">Masuk</button>
        </div>
        <AuthNotice />
      </section>
    </main>
  )
}
