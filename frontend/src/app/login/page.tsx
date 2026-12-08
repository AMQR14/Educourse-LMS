import Link from 'next/link'
import AuthNotice from '@/components/auth/AuthNotice'
import Brand from '@/components/auth/Brand'
import LoginForm from '@/components/auth/LoginForm'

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
        <LoginForm />
        <AuthNotice />
      </section>
    </main>
  )
}
