'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { AlertTriangle, ArrowRight, BookOpen, CalendarClock, CheckCircle2, ClipboardCheck, FileQuestion, UserRound, UsersRound } from 'lucide-react'
import { apiRequest } from '@/lib/api'
import type { ApiItem, ApiList, HasilUjian, Kelas, Paginated, Pengumpulan, Tugas, Ujian } from '@/lib/lms'
import { formatDate, formatExamDate, parseLocalDateTime } from '@/lib/lms'
import Card from '@/components/ui/Card'
import { LoadingSkeleton, SkeletonBlock } from '@/components/ui/Skeleton'

type DashboardRole = 'admin' | 'guru' | 'siswa'
type TeacherSubmissionRow = { id: number; tugasId: number; judul: string; namaKelas: string; namaSiswa: string; submitted_at: string | null }
type TeacherExamReviewRow = { id: number; judul: string; namaKelas: string; pendingCount: number; students: string[] }
type StudentTaskRow = { id: number; judul: string; namaKelas: string; tenggat: string | null; status: string; nilai: number | null; nilaiMaks: number }
type StudentExamRow = { id: number; judul: string; namaKelas: string; waktu_mulai: string | null; durasi_menit: number | null; status: string; nilai: number | null; nilaiMaks: number | null }
type UpcomingExamRow = { id: number; judul: string; namaKelas: string; waktu_mulai: string | null; durasi_menit: number | null; is_published: boolean }

function studentExamStatus(exam: Ujian, result: HasilUjian | null, resultHidden: boolean): string {
  if (resultHidden) return 'Selesai · nilai disembunyikan'
  if (result?.status === 'selesai') return 'Selesai'
  if (result?.status === 'menunggu_penilaian') return 'Menunggu penilaian'

  const now = Date.now()
  const start = parseLocalDateTime(exam.waktu_mulai)
  const examEnd = parseLocalDateTime(exam.waktu_selesai)
  if (result?.status === 'berlangsung') {
    const attemptStart = parseLocalDateTime(result.mulai_at)
    const durationEnd = attemptStart && exam.durasi_menit
      ? new Date(attemptStart.getTime() + exam.durasi_menit * 60_000)
      : null
    const deadline = examEnd && durationEnd
      ? new Date(Math.min(examEnd.getTime(), durationEnd.getTime()))
      : examEnd ?? durationEnd
    return deadline && deadline.getTime() < now ? 'Waktu habis' : 'Sedang dikerjakan'
  }
  if (examEnd && examEnd.getTime() < now) return 'Terlewat'
  if (start && start.getTime() > now) return 'Akan datang'
  return 'Belum dikerjakan'
}

function studentStatusClass(status: string): string {
  if (status === 'Dinilai' || status === 'Selesai' || status.startsWith('Selesai ·')) return 'bg-emerald-50 text-emerald-800'
  if (status === 'Dinilai · terlambat dikumpulkan') return 'bg-amber-50 text-amber-800'
  if (status === 'Terlewat' || status === 'Waktu habis') return 'bg-red-50 text-red-800'
  if (status === 'Menunggu penilaian') return 'bg-amber-50 text-amber-800'
  if (status === 'Terkumpul' || status === 'Terkumpul terlambat' || status === 'Sedang dikerjakan') return 'bg-blue-50 text-blue-800'
  return 'bg-slate-100 text-slate-700'
}

function DashboardCardLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link className="block rounded-md transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700" href={href}>{children}</Link>
}

export default function RoleDashboard({ role }: { role: DashboardRole }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [classCount, setClassCount] = useState(0)
  const [adminMessage, setAdminMessage] = useState('')
  const [userCount, setUserCount] = useState(0)
  const [teacherSubmissions, setTeacherSubmissions] = useState<TeacherSubmissionRow[]>([])
  const [teacherExamsToGrade, setTeacherExamsToGrade] = useState<TeacherExamReviewRow[]>([])
  const [studentTasks, setStudentTasks] = useState<StudentTaskRow[]>([])
  const [studentExams, setStudentExams] = useState<StudentExamRow[]>([])
  const [upcomingExams, setUpcomingExams] = useState<UpcomingExamRow[]>([])
  const [overdueTaskCount, setOverdueTaskCount] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const classRequest = apiRequest<ApiList<Kelas>>('/kelas')
      if (role === 'admin') {
        const [classResponse, ping, users] = await Promise.all([
          classRequest,
          apiRequest<{ message: string }>('/admin/ping'),
          apiRequest<Paginated<unknown>>('/users?per_page=1'),
        ])
        setClassCount(classResponse.data.length)
        setAdminMessage(ping.message)
        setUserCount(users.meta.total)
        return
      }

      const classResponse = await classRequest
      setClassCount(classResponse.data.length)

      if (role === 'guru') {
        const taskGroups = await Promise.all(classResponse.data.map(async (kelas) => {
          const [response, examResponse] = await Promise.all([
            apiRequest<ApiList<Tugas>>(`/kelas/${kelas.id}/tugas`),
            apiRequest<ApiList<Ujian>>(`/kelas/${kelas.id}/ujian`),
          ])
          const [submissions, examsToGrade] = await Promise.all([
            Promise.all(
              response.data.map(async (task) => {
                const submissions = await apiRequest<ApiList<Pengumpulan>>(
                  `/tugas/${task.id}/submissions`,
                )
                return submissions.data
                  .filter((submission) => submission.nilai === null)
                  .map((submission) => ({
                    id: submission.id,
                    tugasId: task.id,
                    judul: task.judul,
                    namaKelas: kelas.nama,
                    namaSiswa:
                      submission.siswa?.nama ?? `Siswa #${submission.user_id}`,
                    submitted_at: submission.submitted_at,
                  }))
              }),
            ),
            Promise.all(
              examResponse.data.map(async (exam) => {
                const resultResponse = await apiRequest<ApiList<HasilUjian>>(
                  `/ujian/${exam.id}/hasil`,
                )
                const pendingResults = resultResponse.data.filter(
                  (result) => result.status === 'menunggu_penilaian',
                )
                return pendingResults.length
                  ? {
                      id: exam.id,
                      judul: exam.judul,
                      namaKelas: kelas.nama,
                      pendingCount: pendingResults.length,
                      students: pendingResults.map(
                        (result) => result.siswa?.nama ?? `Siswa #${result.user_id}`,
                      ),
                    }
                  : null
              }),
            ),
          ])
          return {
            submissions,
            tasks: response.data,
            exams: examResponse.data.map((exam) => ({ id: exam.id, judul: exam.judul, namaKelas: kelas.nama, waktu_mulai: exam.waktu_mulai, durasi_menit: exam.durasi_menit, is_published: exam.is_published })),
            examsToGrade: examsToGrade.filter((exam): exam is TeacherExamReviewRow => exam !== null),
          }
        }))
        setTeacherSubmissions(taskGroups.flatMap((group) => group.submissions.flat()).sort((a, b) => (b.submitted_at ?? '').localeCompare(a.submitted_at ?? '')))
        setTeacherExamsToGrade(taskGroups.flatMap((group) => group.examsToGrade))
        setUpcomingExams(taskGroups.flatMap((group) => group.exams).filter((exam) => exam.is_published && (!exam.waktu_mulai || new Date(exam.waktu_mulai).getTime() >= Date.now())).sort((a, b) => (a.waktu_mulai ?? '').localeCompare(b.waktu_mulai ?? '')))
        setOverdueTaskCount(taskGroups.flatMap((group) => group.tasks).filter((task) => task.tenggat && new Date(task.tenggat).getTime() < Date.now()).length)
        } else {
        const groups = await Promise.all(classResponse.data.map(async (kelas) => {
          const [taskResponse, examResponse] = await Promise.all([
            apiRequest<ApiList<Tugas>>(`/kelas/${kelas.id}/tugas`),
            apiRequest<ApiList<Ujian>>(`/kelas/${kelas.id}/ujian`),
          ])
          const tasks = taskResponse.data.map((task) => {
            const submission = task.pengumpulan?.[0] ?? null
            const isPastDeadline = Boolean(task.tenggat && new Date(task.tenggat).getTime() < Date.now())
            return {
              id: task.id,
              judul: task.judul,
              namaKelas: kelas.nama,
              tenggat: task.tenggat,
              status: submission
                ? submission.nilai !== null ? submission.terlambat ? 'Dinilai · terlambat dikumpulkan' : 'Dinilai' : submission.terlambat ? 'Terkumpul terlambat' : 'Terkumpul'
                : isPastDeadline ? 'Terlewat' : 'Belum dikumpulkan',
              nilai: submission?.nilai === null || submission?.nilai === undefined ? null : Number(submission.nilai),
              nilaiMaks: task.nilai_maks,
            }
          })
          const exams = examResponse.data.map((exam) => {
            const result = exam.hasil_saya ?? null
            const resultHidden = exam.hasil_disembunyikan ?? false
            return {
              id: exam.id,
              judul: exam.judul,
              namaKelas: kelas.nama,
              waktu_mulai: exam.waktu_mulai,
              durasi_menit: exam.durasi_menit,
              status: studentExamStatus(exam, result, resultHidden),
              nilai: result?.status === 'selesai' && !resultHidden ? Number(result.skor) : null,
              nilaiMaks: result?.status === 'selesai' && !resultHidden ? Number(result.skor_maks) : null,
            }
          })
          return { tasks, exams }
        }))
        setStudentTasks(groups.flatMap((group) => group.tasks))
        setStudentExams(groups.flatMap((group) => group.exams))
        setOverdueTaskCount(groups.flatMap((group) => group.tasks).filter((task) => task.status === 'Terlewat').length)
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Ringkasan dashboard tidak dapat dimuat.')
    } finally {
      setLoading(false)
    }
  }, [role])

  useEffect(() => { void load() }, [load])

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {error && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><p role="alert">{error}</p><button className="font-semibold underline" onClick={() => void load()} type="button">Coba lagi</button></div>}
      {loading ? <LoadingSkeleton className="space-y-5" label="Memuat dashboard">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={index}>
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="mt-5 h-9 w-20" />
              <SkeletonBlock className="mt-3 h-3 w-40" />
            </div>
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          {Array.from({ length: 2 }, (_, index) => (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={index}>
              <SkeletonBlock className="h-5 w-44" />
              <SkeletonBlock className="mt-5 h-20 w-full rounded-lg" />
              <SkeletonBlock className="mt-4 h-3 w-5/6" />
              <SkeletonBlock className="mt-2 h-3 w-2/3" />
            </div>
          ))}
        </div>
      </LoadingSkeleton> : <>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DashboardCardLink href={role === 'admin' ? '/admin/kelas' : role === 'guru' ? '/guru/kelas' : '/siswa/kelas'}>
            <Card description="Kelas yang terlihat pada akun ini." title="Kelas"><div className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-full bg-blue-50 text-blue-700"><BookOpen aria-hidden="true" className="size-5" /></span><p className="text-3xl font-semibold text-blue-800">{classCount}</p></div></Card>
          </DashboardCardLink>
          {role === 'admin' && <DashboardCardLink href="/admin/pengguna"><Card description={adminMessage} title="Pengguna terdaftar"><div className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-full bg-blue-50 text-blue-700"><UsersRound aria-hidden="true" className="size-5" /></span><p className="text-3xl font-semibold text-blue-800">{userCount}</p></div></Card></DashboardCardLink>}
          {role === 'guru' && <DashboardCardLink href="/guru/tugas"><Card description="Belum dinilai." title="Pengumpulan menunggu"><div className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-full bg-blue-50 text-blue-700"><ClipboardCheck aria-hidden="true" className="size-5" /></span><p className="text-3xl font-semibold text-blue-800">{teacherSubmissions.length}</p></div></Card></DashboardCardLink>}
          {role === 'siswa' && <DashboardCardLink href="/siswa/ujian"><Card description="Ujian yang dipublikasikan dari kelasmu." title="Ujian tersedia"><div className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-full bg-blue-50 text-blue-700"><FileQuestion aria-hidden="true" className="size-5" /></span><p className="text-3xl font-semibold text-blue-800">{studentExams.length}</p></div></Card></DashboardCardLink>}
          {(role === 'guru' || role === 'siswa') && <DashboardCardLink href={role === 'guru' ? '/guru/tugas' : '/siswa/tugas'}><Card description={role === 'guru' ? 'Tugas dengan tenggat yang telah lewat.' : 'Tugas yang belum dikumpulkan dan sudah melewati tenggat.'} title="Perlu perhatian"><div className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-full bg-amber-50 text-amber-700"><AlertTriangle aria-hidden="true" className="size-5" /></span><p className="text-3xl font-semibold text-amber-800">{overdueTaskCount}</p></div></Card></DashboardCardLink>}
        </div>
        {role === 'guru' && upcomingExams.length > 0 && <Card description="Ujian yang dipublikasikan dan jadwalnya belum lewat." title="Ujian mendatang">
          <div className="grid gap-3 md:grid-cols-2">{upcomingExams.slice(0, 4).map((exam) => <Link className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700" href={`/guru/ujian/${exam.id}`} key={exam.id}><p className="font-bold text-slate-900">{exam.judul}</p><p className="mt-1 text-xs font-semibold text-teal-700">{exam.namaKelas}</p><p className="mt-3 flex items-center gap-2 text-sm text-slate-600"><CalendarClock aria-hidden="true" className="size-4" />{formatExamDate(exam.waktu_mulai)}</p></Link>)}</div>
        </Card>}
        {role === 'guru' && <Card description="Urutan terbaru terlebih dahulu." title="Pengumpulan untuk diperiksa">
          {teacherSubmissions.length === 0 ? <div className="rounded-lg border border-dashed border-slate-300 px-5 py-8 text-center"><CheckCircle2 aria-hidden="true" className="mx-auto size-8 text-emerald-700" /><p className="mt-3 font-medium text-slate-700">Semua pengumpulan sudah diperiksa</p></div> : (
            <div className="grid gap-3 md:grid-cols-2">
              {teacherSubmissions.slice(0, 10).map((submission) => (
                <Link className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700" href={`/guru/tugas?task=${submission.tugasId}`} key={submission.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-bold text-slate-900">{submission.judul}</p><p className="mt-1 text-xs font-semibold text-teal-700">{submission.namaKelas}</p></div>
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">Perlu dinilai</span>
                  </div>
                  <p className="mt-4 flex items-center gap-2 text-sm text-slate-600"><UserRound aria-hidden="true" className="size-4" />{submission.namaSiswa}</p>
                  <p className="mt-1 flex items-center gap-2 text-xs text-slate-500"><CalendarClock aria-hidden="true" className="size-4" />Dikumpulkan {formatDate(submission.submitted_at)}</p>
                </Link>
              ))}
            </div>
          )}
        </Card>}
        {role === 'guru' && <Card description="Jawaban ujian esai yang belum selesai dinilai." title="Ujian menunggu penilaian">
          {teacherExamsToGrade.length === 0 ? <div className="rounded-lg border border-dashed border-slate-300 px-5 py-8 text-center"><CheckCircle2 aria-hidden="true" className="mx-auto size-8 text-emerald-700" /><p className="mt-3 font-medium text-slate-700">Tidak ada ujian yang menunggu penilaian</p></div> : (
            <div className="grid gap-3 md:grid-cols-2">
              {teacherExamsToGrade.map((exam) => (
                <Link className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700" href={`/guru/ujian/${exam.id}`} key={exam.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-bold text-slate-900">{exam.judul}</p><p className="mt-1 text-xs font-semibold text-teal-700">{exam.namaKelas}</p></div>
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">{exam.pendingCount} perlu dinilai</span>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">{exam.students.slice(0, 3).join(', ')}{exam.students.length > 3 ? ` + ${exam.students.length - 3} lainnya` : ''}</p>
                </Link>
              ))}
            </div>
          )}
        </Card>}
        {role === 'siswa' && <>
          <Card title="Tugas dari kelas saya">
            {studentTasks.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">Belum ada tugas.</p> : <div className="grid gap-3 md:grid-cols-2">
              {studentTasks.slice(0, 10).map((task) => (
                <Link className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700" href={`/siswa/tugas?task=${task.id}`} key={task.id}>
                  <div className="flex items-start justify-between gap-3"><p className="font-bold text-slate-900">{task.judul}</p><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${studentStatusClass(task.status)}`}>{task.status}</span></div>
                  <span className="mt-1 inline-block text-xs font-semibold text-teal-800">{task.namaKelas}</span>
                  <p className="mt-4 text-sm text-slate-600">Tenggat: {formatDate(task.tenggat)}</p>
                  <div className={`mt-4 flex items-center justify-between gap-3 rounded-lg border p-3 ${task.nilai !== null ? 'border-emerald-100 bg-emerald-50/60' : 'border-slate-200 bg-slate-50'}`}>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{task.nilai !== null ? 'Nilai tugas' : 'Status nilai'}</p>
                      <p className={`mt-1 text-sm font-bold ${task.nilai !== null ? 'text-emerald-900' : 'text-slate-700'}`}>
                        {task.nilai !== null ? `${task.nilai}/${task.nilaiMaks}` : task.status === 'Terlewat' ? 'Tidak dikumpulkan' : task.status.includes('Terkumpul') ? 'Menunggu penilaian' : 'Belum tersedia'}
                      </p>
                    </div>
                    {task.nilai !== null && <span className="rounded-full bg-white px-2.5 py-1 text-sm font-bold text-emerald-800">{task.nilaiMaks > 0 ? Math.round((task.nilai / task.nilaiMaks) * 100) : 0}%</span>}
                  </div>
                </Link>
              ))}
            </div>}
          </Card>
          <Card title="Ujian dari kelas saya">
            {studentExams.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">Belum ada ujian tersedia.</p> : <div className="grid gap-3 md:grid-cols-2">
              {studentExams.slice(0, 10).map((exam) => (
                <Link className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700" href={`/siswa/ujian/${exam.id}`} key={exam.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700"><FileQuestion aria-hidden="true" className="size-5" /></span><div className="min-w-0"><p className="font-bold text-slate-900">{exam.judul}</p><span className="mt-1 inline-block text-xs font-semibold text-teal-800">{exam.namaKelas}</span></div></div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${studentStatusClass(exam.status)}`}>{exam.status}</span>
                  </div>
                  <p className="mt-4 text-sm text-slate-600">{formatExamDate(exam.waktu_mulai)}</p>
                  <p className="mt-1 text-xs text-slate-500">{exam.durasi_menit ? `${exam.durasi_menit} menit` : 'Durasi tidak ditentukan'}</p>
                  <div className={`mt-4 flex items-center justify-between gap-3 rounded-lg border p-3 ${exam.nilai !== null ? 'border-emerald-100 bg-emerald-50/60' : 'border-slate-200 bg-slate-50'}`}>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{exam.nilai !== null ? 'Nilai akhir ujian' : 'Status nilai'}</p>
                      <p className={`mt-1 text-sm font-bold ${exam.nilai !== null ? 'text-emerald-900' : 'text-slate-700'}`}>
                        {exam.nilai !== null ? `${exam.nilai}/${exam.nilaiMaks}` : exam.status === 'Menunggu penilaian' ? 'Menunggu penilaian' : exam.status.startsWith('Selesai ·') ? 'Nilai disembunyikan' : exam.status === 'Terlewat' || exam.status === 'Waktu habis' ? 'Tidak ada nilai' : 'Belum tersedia'}
                      </p>
                    </div>
                    {exam.nilai !== null && exam.nilaiMaks !== null && <span className="rounded-full bg-white px-2.5 py-1 text-sm font-bold text-emerald-800">{exam.nilaiMaks > 0 ? Math.round((exam.nilai / exam.nilaiMaks) * 100) : 0}%</span>}
                  </div>
                </Link>
              ))}
            </div>}
          </Card>
        </>}
        {role === 'admin' && <>
          <Card description="Akses langsung ke bagian administrasi yang paling sering digunakan." title="Kelola sistem">
            <div className="grid gap-3 sm:grid-cols-2">
              <Link className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md" href="/admin/pengguna">
                <span className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-lg bg-teal-50 text-teal-800"><UsersRound aria-hidden="true" className="size-5" /></span><span><span className="block font-semibold text-slate-900">Pengguna</span><span className="block text-sm text-slate-500">{userCount} akun terdaftar</span></span></span>
                <ArrowRight aria-hidden="true" className="size-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-800" />
              </Link>
              <Link className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md" href="/admin/kelas">
                <span className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-lg bg-teal-50 text-teal-800"><BookOpen aria-hidden="true" className="size-5" /></span><span><span className="block font-semibold text-slate-900">Kelas</span><span className="block text-sm text-slate-500">{classCount} kelas tersedia</span></span></span>
                <ArrowRight aria-hidden="true" className="size-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-800" />
              </Link>
            </div>
          </Card>
          <Card title="Status layanan">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full bg-emerald-50 text-emerald-700"><CheckCircle2 aria-hidden="true" className="size-5" /></span>
              <div><p className="font-semibold text-slate-900">API Laravel terhubung</p><p className="text-sm text-slate-600">{adminMessage}</p></div>
            </div>
          </Card>
        </>}
      </>}
    </div>
  )
}
