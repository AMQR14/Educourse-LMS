import Link from 'next/link'
import Brand from '@/components/auth/Brand'

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white px-5 py-7 sm:px-8 sm:py-9">
      <header className="mx-auto flex w-full max-w-6xl items-center">
        <Brand />
      </header>
      <section className="mx-auto grid min-h-[calc(100vh-120px)] w-full max-w-6xl items-center py-16 md:grid-cols-[minmax(0,1fr)_300px] md:gap-20">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-blue-700">Portal pembelajaran EduCourse</p>
          <h1 className="mt-5 max-w-xl text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">Belajar dan mengajar, lebih terarah.</h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">Satu ruang untuk mendukung kegiatan belajar, materi, tugas, dan ujian bagi guru dan siswa.</p>
          <div className="mt-9">
            <Link className="inline-flex min-h-12 items-center justify-center rounded-lg bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700" href="/login">Masuk</Link>
          </div>
        </div>
        <aside className="mt-12 border-l-2 border-blue-700 py-1 pl-6 md:mt-0" aria-label="Tentang EduCourse">
          <h2 className="text-sm font-semibold text-slate-900">Ruang belajar yang terhubung</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">Akses kegiatan pembelajaran dalam satu platform yang mudah digunakan.</p>
        </aside>
      </section>
      <footer className="mx-auto w-full max-w-6xl border-t border-slate-100 pt-5 text-xs text-slate-500">EduCourse · Platform pembelajaran untuk guru dan siswa</footer>
    </main>
  )
}
