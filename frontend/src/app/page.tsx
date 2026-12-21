import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  FileQuestion,
  GraduationCap,
  UsersRound,
} from "lucide-react";
import Brand from "@/components/auth/Brand";
import Footer from "@/components/layout/Footer";

const learningFeatures = [
  {
    title: "Materi terpusat",
    description:
      "Temukan materi belajar di dalam kelas tanpa perlu berpindah-pindah tempat.",
    icon: BookOpen,
  },
  {
    title: "Tugas lebih teratur",
    description:
      "Lihat tenggat, kumpulkan jawaban, dan pantau status serta nilai tugas.",
    icon: ClipboardList,
  },
  {
    title: "Ujian terpantau",
    description:
      "Ikuti ujian sesuai jadwal dan lihat hasil setelah proses penilaian selesai.",
    icon: FileQuestion,
  },
];

const activityItems = [
  {
    title: "Kelas dan materi",
    description: "Semua pembelajaran dalam konteks kelas",
    icon: BookOpen,
  },
  {
    title: "Tugas dan pengumpulan",
    description: "Tenggat, jawaban, dan umpan balik",
    icon: ClipboardList,
  },
  {
    title: "Ujian dan hasil",
    description: "Jadwal ujian dan progres penilaian",
    icon: FileQuestion,
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:px-5">
          <Brand />
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-6 md:flex"
          >
            <a
              className="text-sm font-semibold text-slate-600 transition hover:text-blue-700"
              href="#fitur"
            >
              Fitur
            </a>
            <a
              className="text-sm font-semibold text-slate-600 transition hover:text-blue-700"
              href="#pengguna"
            >
              Untuk siapa
            </a>
          </nav>
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-blue-700 px-5 text-sm font-bold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            href="/login"
          >
            Masuk
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </header>

        <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(22rem,0.95fr)]">
            <div className="relative isolate overflow-hidden bg-blue-900 px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-12 lg:py-16">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-24 -z-10 size-72 rounded-full border-[36px] border-white/5"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-28 right-20 -z-10 size-64 rounded-full bg-white/5"
              />
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-white/90">
                <GraduationCap aria-hidden="true" className="size-4" />
                Portal pembelajaran sekolah
              </p>
              <h1 className="mt-6 max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Belajar dan mengajar, lebih terarah.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8">
                Satu ruang untuk mengelola kelas, membagikan materi, mengerjakan
                tugas, dan mengikuti ujian.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-blue-900 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  href="/login"
                >
                  Masuk ke EduCourse
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                <a
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/30 px-5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  href="#fitur"
                >
                  Jelajahi fitur
                </a>
              </div>
            </div>

            <aside
              aria-label="Ringkasan aktivitas belajar"
              className="flex flex-col justify-center bg-white p-5 sm:p-8 lg:p-10"
            >
              <div className="flex items-start gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-800">
                  <UsersRound aria-hidden="true" className="size-6" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                    Satu alur pembelajaran
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    Dari kelas sampai penilaian
                  </h2>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {activityItems.map(
                  ({ description, icon: Icon, title }, index) => (
                    <div
                      className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                      key={title}
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-teal-800 shadow-sm">
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900">{title}</p>
                        <p className="mt-0.5 text-sm leading-5 text-slate-500">
                          {description}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-slate-500"
                      >
                        {index + 1}
                      </span>
                    </div>
                  ),
                )}
              </div>
            </aside>
          </div>
        </section>

        <section className="mt-12 sm:mt-16" id="fitur">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-blue-700">
                Belajar dalam satu tempat
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Semua yang dibutuhkan untuk belajar
              </h2>
            </div>
            <p className="max-w-lg text-sm leading-6 text-slate-600">
              Aktivitas belajar tersusun rapi agar siswa dan guru mudah
              menemukan hal yang perlu dilakukan.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {learningFeatures.map(({ description, icon: Icon, title }) => (
              <article
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                key={title}
              >
                <span className="grid size-11 place-items-center rounded-lg bg-teal-50 text-teal-800">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="mt-12 grid gap-4 md:mt-16 md:grid-cols-2"
          id="pengguna"
        >
          <article className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-800">
              <GraduationCap aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Untuk guru</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Kelola kelas, bagikan bahan ajar, susun tugas dan ujian, lalu
                tinjau hasil pekerjaan siswa.
              </p>
            </div>
          </article>
          <article className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-800">
              <BookOpen aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Untuk siswa</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Ikuti materi kelas, kumpulkan tugas, kerjakan ujian, dan pantau
                hasil yang sudah dinilai.
              </p>
            </div>
          </article>
        </section>

        <div className="mt-12 sm:mt-16">
          <Footer className="rounded-2xl" />
        </div>
      </div>
    </main>
  );
}
