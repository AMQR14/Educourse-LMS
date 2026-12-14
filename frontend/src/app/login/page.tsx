import Link from 'next/link'
import AuthNotice from '@/components/auth/AuthNotice'
import Brand from '@/components/auth/Brand'
import LoginForm from '@/components/auth/LoginForm'

export default function LoginPage() {
  return (
    <main className="grid min-h-screen bg-slate-50 md:grid-cols-2">
      <section className="relative flex min-h-[34vh] flex-col justify-between overflow-hidden bg-blue-900 px-6 py-7 text-white sm:px-10 md:min-h-screen md:px-14 md:py-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full border-[36px] border-white/5" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 right-20 size-64 rounded-full bg-white/5" />
        <Brand />
        <div className="relative my-10 max-w-xl md:my-0">
          <p className="text-sm font-extrabold uppercase tracking-[0.16em] text-amber-400">Portal pembelajaran</p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">Belajar dan mengajar, lebih terarah.</h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-white/85">Masuk untuk melihat kelas, materi, tugas, dan ujian yang menjadi bagian dari kegiatan belajar Anda.</p>
        </div>
        <p className="relative text-sm text-white/75">Platform pembelajaran sekolah</p>
      </section>
      <section className="flex min-h-[66vh] items-center justify-center bg-slate-50 px-5 py-10 sm:px-8 md:min-h-screen">
        <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-7 md:hidden"><Brand /></div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-amber-400">Selamat datang kembali</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900" id="login-title">Masuk ke akun Anda</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Gunakan alamat email dan kata sandi yang terdaftar.</p>
          <LoginForm />
          <AuthNotice />
        </div>
      </section>
    </main>
  )
}
