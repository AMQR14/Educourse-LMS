'use client'

import { useCallback, useEffect, useState } from 'react'
import { BookOpen, ClipboardCheck, FileQuestion, UsersRound } from 'lucide-react'
import { apiRequest } from '@/lib/api'
import type { ApiItem, ApiList, Kelas, Paginated, Pengumpulan, Tugas, Ujian } from '@/lib/lms'
import { formatDate, formatExamDate } from '@/lib/lms'
import Card from '@/components/ui/Card'
import Table, { type TableColumn } from '@/components/ui/Table'

type DashboardRole = 'admin' | 'guru' | 'siswa'
type TeacherSubmissionRow = { id: number; judul: string; namaKelas: string; namaSiswa: string; submitted_at: string | null }
type StudentTaskRow = { id: number; judul: string; namaKelas: string; tenggat: string | null; status: string; nilai: string }
type StudentExamRow = { id: number; judul: string; namaKelas: string; waktu_mulai: string | null; durasi_menit: number | null }

export default function RoleDashboard({ role }: { role: DashboardRole }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [classCount, setClassCount] = useState(0)
  const [adminMessage, setAdminMessage] = useState('')
  const [userCount, setUserCount] = useState(0)
  const [teacherSubmissions, setTeacherSubmissions] = useState<TeacherSubmissionRow[]>([])
  const [studentTasks, setStudentTasks] = useState<StudentTaskRow[]>([])
  const [studentExams, setStudentExams] = useState<StudentExamRow[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const classResponse = await apiRequest<ApiList<Kelas>>('/kelas')
      setClassCount(classResponse.data.length)

      if (role === 'admin') {
        const [ping, users] = await Promise.all([
          apiRequest<{ message: string }>('/admin/ping'),
          apiRequest<Paginated<unknown>>('/users?per_page=1'),
        ])
        setAdminMessage(ping.message)
        setUserCount(users.meta.total)
      } else if (role === 'guru') {
        const taskGroups = await Promise.all(classResponse.data.map(async (kelas) => {
          const response = await apiRequest<ApiList<Tugas>>(`/kelas/${kelas.id}/tugas`)
          return Promise.all(response.data.map(async (task) => {
            const submissions = await apiRequest<ApiList<Pengumpulan>>(`/tugas/${task.id}/submissions`)
            return submissions.data.filter((submission) => submission.nilai === null).map((submission) => ({
              id: submission.id,
              judul: task.judul,
              namaKelas: kelas.nama,
              namaSiswa: submission.siswa?.nama ?? `Siswa #${submission.user_id}`,
              submitted_at: submission.submitted_at,
            }))
          }))
        }))
        setTeacherSubmissions(taskGroups.flat(2).sort((a, b) => (b.submitted_at ?? '').localeCompare(a.submitted_at ?? '')))
      } else {
        const groups = await Promise.all(classResponse.data.map(async (kelas) => {
          const [taskResponse, examResponse] = await Promise.all([
            apiRequest<ApiList<Tugas>>(`/kelas/${kelas.id}/tugas`),
            apiRequest<ApiList<Ujian>>(`/kelas/${kelas.id}/ujian`),
          ])
          const tasks = await Promise.all(taskResponse.data.map(async (task) => {
            const response = await apiRequest<ApiItem<Pengumpulan | null>>(`/tugas/${task.id}/submission`)
            const submission = response.data
            return {
              id: task.id,
              judul: task.judul,
              namaKelas: kelas.nama,
              tenggat: task.tenggat,
              status: submission ? submission.nilai !== null ? 'Dinilai' : submission.terlambat ? 'Terkumpul terlambat' : 'Terkumpul' : 'Belum dikumpulkan',
              nilai: submission?.nilai === null || submission?.nilai === undefined ? '—' : `${submission.nilai}/${task.nilai_maks}`,
            }
          }))
          return { tasks, exams: examResponse.data.map((exam) => ({
            id: exam.id, judul: exam.judul, namaKelas: kelas.nama, waktu_mulai: exam.waktu_mulai, durasi_menit: exam.durasi_menit,
          })) }
        }))
        setStudentTasks(groups.flatMap((group) => group.tasks))
        setStudentExams(groups.flatMap((group) => group.exams))
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Ringkasan dashboard tidak dapat dimuat.')
    } finally {
      setLoading(false)
    }
  }, [role])

  useEffect(() => { void load() }, [load])

  const pendingColumns: TableColumn<TeacherSubmissionRow>[] = [
    { key: 'tugas', header: 'Tugas', cell: (row) => row.judul },
    { key: 'kelas', header: 'Kelas', cell: (row) => row.namaKelas },
    { key: 'siswa', header: 'Siswa', cell: (row) => row.namaSiswa },
    { key: 'waktu', header: 'Dikumpulkan', cell: (row) => formatDate(row.submitted_at) },
  ]
  const taskColumns: TableColumn<StudentTaskRow>[] = [
    { key: 'tugas', header: 'Tugas', cell: (row) => row.judul },
    { key: 'kelas', header: 'Kelas', cell: (row) => row.namaKelas },
    { key: 'tenggat', header: 'Tenggat', cell: (row) => formatDate(row.tenggat) },
    { key: 'status', header: 'Status', cell: (row) => row.status },
    { key: 'nilai', header: 'Nilai', cell: (row) => row.nilai },
  ]
  const examColumns: TableColumn<StudentExamRow>[] = [
    { key: 'ujian', header: 'Ujian', cell: (row) => row.judul },
    { key: 'kelas', header: 'Kelas', cell: (row) => row.namaKelas },
    { key: 'mulai', header: 'Mulai', cell: (row) => formatExamDate(row.waktu_mulai) },
    { key: 'durasi', header: 'Durasi', cell: (row) => row.durasi_menit ? `${row.durasi_menit} menit` : 'Tidak ditentukan' },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {error && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><p role="alert">{error}</p><button className="font-semibold underline" onClick={() => void load()} type="button">Coba lagi</button></div>}
      {loading ? <p className="py-8 text-center text-sm text-slate-500">Memuat dashboard…</p> : <>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card description="Kelas yang terlihat pada akun ini." title="Kelas"><div className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-full bg-blue-50 text-blue-700"><BookOpen aria-hidden="true" className="size-5" /></span><p className="text-3xl font-semibold text-blue-800">{classCount}</p></div></Card>
          {role === 'admin' && <Card description={adminMessage} title="Pengguna terdaftar"><div className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-full bg-blue-50 text-blue-700"><UsersRound aria-hidden="true" className="size-5" /></span><p className="text-3xl font-semibold text-blue-800">{userCount}</p></div></Card>}
          {role === 'guru' && <Card description="Belum dinilai." title="Pengumpulan menunggu"><div className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-full bg-blue-50 text-blue-700"><ClipboardCheck aria-hidden="true" className="size-5" /></span><p className="text-3xl font-semibold text-blue-800">{teacherSubmissions.length}</p></div></Card>}
          {role === 'siswa' && <Card description="Ujian yang dipublikasikan dari kelasmu." title="Ujian tersedia"><div className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-full bg-blue-50 text-blue-700"><FileQuestion aria-hidden="true" className="size-5" /></span><p className="text-3xl font-semibold text-blue-800">{studentExams.length}</p></div></Card>}
        </div>
        {role === 'guru' && <Card title="Pengumpulan untuk diperiksa"><Table caption="Pengumpulan tugas yang belum dinilai" columns={pendingColumns} emptyMessage="Belum ada pengumpulan yang menunggu penilaian." getRowKey={(row) => row.id} rows={teacherSubmissions.slice(0, 10)} /></Card>}
        {role === 'siswa' && <>
          <Card title="Tugas dari kelas saya"><Table caption="Tugas dan status pengumpulan" columns={taskColumns} emptyMessage="Belum ada tugas." getRowKey={(row) => row.id} rows={studentTasks.slice(0, 10)} /></Card>
          <Card title="Ujian dari kelas saya"><Table caption="Ujian yang dipublikasikan" columns={examColumns} emptyMessage="Belum ada ujian tersedia." getRowKey={(row) => row.id} rows={studentExams.slice(0, 10)} /></Card>
        </>}
        {role === 'admin' && <Card title="Status API"><p className="text-sm text-slate-700">{adminMessage}</p></Card>}
      </>}
    </div>
  )
}
