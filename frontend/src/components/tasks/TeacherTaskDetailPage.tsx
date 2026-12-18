'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CalendarClock, CheckCircle2, ClipboardList, Clock3, Download, FileText, GraduationCap, Search, UsersRound } from 'lucide-react'
import { ApiError, apiRequest, saveDownload } from '@/lib/api'
import type { ApiItem, ApiList, Kelas, Pengumpulan, Tugas } from '@/lib/lms'
import { formatDate } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import { LoadingSkeleton, SkeletonBlock } from '@/components/ui/Skeleton'
import { FilePreview } from '@/components/ui/FileUploadField'
import { BackLink } from '@/components/ui/BackLink'
import SelectField from '@/components/ui/SelectField'

type TaskDetails = Tugas & { kelas?: Pick<Kelas, 'id' | 'nama' | 'guru_id'> }
type GradeValue = { nilai: string; catatan: string }

function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : error instanceof Error ? error.message : 'Detail tugas gagal dimuat.'
}

export default function TeacherTaskDetailPage({ taskId }: { taskId: number }) {
  const [task, setTask] = useState<TaskDetails | null>(null)
  const [submissions, setSubmissions] = useState<Pengumpulan[]>([])
  const [grades, setGrades] = useState<Record<number, GradeValue>>({})
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'pending' | 'graded'>('all')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [taskResponse, submissionResponse] = await Promise.all([
        apiRequest<ApiItem<TaskDetails>>(`/tugas/${taskId}`),
        apiRequest<ApiList<Pengumpulan>>(`/tugas/${taskId}/submissions`),
      ])
      setTask(taskResponse.data)
      setSubmissions(submissionResponse.data)
      setGrades(Object.fromEntries(submissionResponse.data.map((item) => [item.id, {
        nilai: item.nilai === null ? '' : String(item.nilai),
        catatan: item.catatan ?? '',
      }])))
    } catch (loadError) {
      setError(errorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [taskId])

  useEffect(() => { void load() }, [load])

  async function download(path: string, name: string) {
    try {
      await saveDownload(path, name)
    } catch (downloadError) {
      setError(errorMessage(downloadError))
    }
  }

  async function gradeSubmission(submission: Pengumpulan) {
    if (!task) return
    const value = grades[submission.id] ?? { nilai: '', catatan: '' }
    const numericGrade = Number(value.nilai)
    if (!value.nilai || !Number.isFinite(numericGrade) || numericGrade < 0 || numericGrade > task.nilai_maks) {
      setError(`Masukkan nilai antara 0 dan ${task.nilai_maks}.`)
      return
    }
    setSavingId(submission.id)
    setError(null)
    setNotice(null)
    try {
      const result = await apiRequest<ApiItem<Pengumpulan>>(`/tugas/${task.id}/submissions/${submission.id}/grade`, {
        method: 'PUT',
        body: { nilai: numericGrade, catatan: value.catatan.trim() || null },
      })
      setSubmissions((current) => current.map((item) => item.id === result.data.id ? result.data : item))
      setNotice(`Nilai untuk ${submission.siswa?.nama ?? 'siswa'} berhasil disimpan.`)
    } catch (saveError) {
      setError(errorMessage(saveError))
    } finally {
      setSavingId(null)
    }
  }

  const gradedCount = submissions.filter((item) => item.nilai !== null).length
  const pendingCount = submissions.length - gradedCount
  const visibleSubmissions = useMemo(() => submissions.filter((submission) => {
    const name = submission.siswa?.nama ?? ''
    const matchesSearch = `${name} ${submission.siswa?.email ?? ''} ${submission.siswa?.nis ?? ''}`.toLowerCase().includes(search.trim().toLowerCase())
    const matchesStatus = status === 'all' || (status === 'graded' ? submission.nilai !== null : submission.nilai === null)
    return matchesSearch && matchesStatus
  }), [search, status, submissions])

  if (loading) return <div className="mx-auto max-w-5xl space-y-5">
    <LoadingSkeleton className="space-y-5" label="Memuat detail tugas">
      <SkeletonBlock className="h-5 w-44" />
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="flex items-start gap-4"><SkeletonBlock className="size-12 shrink-0 rounded-xl" /><div className="flex-1"><SkeletonBlock className="h-4 w-32" /><SkeletonBlock className="mt-3 h-7 w-2/3" /><SkeletonBlock className="mt-3 h-4 w-36" /></div><SkeletonBlock className="h-7 w-28 rounded-full" /></div><div className="mt-6 grid gap-3 sm:grid-cols-3"><SkeletonBlock className="h-20 rounded-xl" /><SkeletonBlock className="h-20 rounded-xl" /><SkeletonBlock className="h-20 rounded-xl" /></div></section>
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 px-5 py-4"><SkeletonBlock className="h-5 w-48" /><SkeletonBlock className="mt-2 h-4 w-64" /></div><div className="space-y-4 p-5"><SkeletonBlock className="h-10 w-full rounded-xl" /><SkeletonBlock className="h-32 w-full rounded-xl" /><SkeletonBlock className="h-12 w-36 rounded-full" /></div></section>
    </LoadingSkeleton>
  </div>

  if (!task) return <div className="mx-auto max-w-5xl space-y-4"><p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{error ?? 'Tugas tidak ditemukan atau Anda tidak memiliki akses.'}</p><div className="flex flex-wrap gap-2"><Button onClick={() => void load()} size="small" variant="secondary">Coba lagi</Button><BackLink href="/guru/tugas">Kembali ke tugas</BackLink></div></div>

  const isPastDue = Boolean(task.tenggat && new Date(task.tenggat).getTime() < Date.now())
  const taskStatus = isPastDue ? 'Tenggat lewat' : 'Aktif'

  return <div className="mx-auto max-w-5xl space-y-5">
    <BackLink href="/guru/tugas">Kembali ke daftar tugas</BackLink>
    {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
    {notice && <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{notice}</p>}

    <header className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-800"><ClipboardList aria-hidden="true" className="size-6" /></span><div className="min-w-0"><p className="text-sm font-semibold text-teal-800">Detail tugas</p><h1 className="mt-1 break-words text-2xl font-bold text-slate-900">{task.judul}</h1><Link className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-teal-800 hover:underline" href={task.kelas ? `/guru/kelas/${task.kelas.id}` : '/guru/kelas'}><GraduationCap aria-hidden="true" className="size-4" />{task.kelas?.nama ?? 'Kelas'}</Link></div></div>
        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${isPastDue ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>{taskStatus}</span>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4"><CalendarClock aria-hidden="true" className="mt-0.5 size-5 text-slate-500" /><div><p className="text-xs font-medium text-slate-500">Tenggat</p><p className="mt-1 font-semibold text-slate-900">{formatDate(task.tenggat)}</p></div></div>
        <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4"><UsersRound aria-hidden="true" className="mt-0.5 size-5 text-slate-500" /><div><p className="text-xs font-medium text-slate-500">Sudah mengumpulkan</p><p className="mt-1 font-semibold text-slate-900">{submissions.length} siswa</p></div></div>
        <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4"><CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 text-slate-500" /><div><p className="text-xs font-medium text-slate-500">Menunggu penilaian</p><p className="mt-1 font-semibold text-slate-900">{pendingCount} jawaban</p></div></div>
      </div>
    </header>

    <Card description="Instruksi dan bahan yang dilihat siswa saat mengerjakan tugas." title="Instruksi tugas">
      <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{task.text || 'Belum ada instruksi tambahan untuk tugas ini.'}</p>
      <p className="mt-4 text-sm text-slate-600">Nilai maksimal: <strong className="text-slate-900">{task.nilai_maks} poin</strong></p>
      {task.file && <div className="mt-4 flex flex-wrap gap-2"><FilePreview fallbackName={`lampiran-${task.judul}`} name={`Lampiran tugas · ${task.judul}`} url={`/tugas/${task.id}/download`} /><Button onClick={() => void download(`/tugas/${task.id}/download`, `lampiran-${task.judul}`)} size="small" variant="secondary"><Download aria-hidden="true" className="size-4" />Unduh lampiran</Button></div>}
    </Card>

    <Card description="Baca jawaban siswa, lalu masukkan nilai dan catatan sebelum menyimpan." title="Pengumpulan siswa">
      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-end">
        <label className="block text-sm font-medium text-slate-800" htmlFor="submission-search">Cari siswa<div className="relative mt-1.5"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20" id="submission-search" onChange={(event) => setSearch(event.target.value)} placeholder="Nama, email, atau NIS" value={search} /></div></label>
        <label className="block text-sm font-medium text-slate-800" htmlFor="submission-status">Status penilaian<SelectField className="mt-1.5" id="submission-status" onChange={(value) => setStatus(value as typeof status)} options={[{ value: 'all', label: `Semua (${submissions.length})` }, { value: 'pending', label: `Menunggu (${pendingCount})` }, { value: 'graded', label: `Selesai dinilai (${gradedCount})` }]} value={status} /></label>
      </div>
      {submissions.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center"><UsersRound aria-hidden="true" className="mx-auto size-8 text-slate-400" /><p className="mt-3 font-semibold text-slate-700">Belum ada pengumpulan</p><p className="mt-1 text-sm text-slate-500">Jawaban siswa akan muncul di sini setelah tugas dikirim.</p></div> : visibleSubmissions.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center text-sm text-slate-600">Tidak ada pengumpulan yang cocok. Coba ubah pencarian atau status.</p> : <div className="space-y-4">
        {visibleSubmissions.map((submission) => {
          const value = grades[submission.id] ?? { nilai: '', catatan: '' }
          const isGraded = submission.nilai !== null
          return <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={submission.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-800"><GraduationCap aria-hidden="true" className="size-5" /></span><div className="min-w-0"><h2 className="truncate font-bold text-slate-900">{submission.siswa?.nama ?? `Siswa #${submission.user_id}`}</h2><p className="mt-1 break-all text-sm text-slate-500">{submission.siswa?.email ?? 'Email tidak tersedia'}{submission.siswa?.nis ? ` · NIS ${submission.siswa.nis}` : ''}</p></div></div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isGraded ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{isGraded ? `Dinilai · ${submission.nilai}/${task.nilai_maks}` : 'Menunggu penilaian'}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600"><span className="inline-flex items-center gap-1.5"><Clock3 aria-hidden="true" className="size-4" />{submission.submitted_at ? formatDate(submission.submitted_at) : 'Waktu tidak tersedia'}</span>{submission.terlambat && <span className="font-semibold text-amber-800">Dikumpulkan terlambat</span>}</div>
            <section className="mt-4 rounded-xl bg-slate-50 p-4"><h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Jawaban siswa</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{submission.jawaban || 'Siswa tidak menambahkan jawaban tertulis.'}</p></section>
            {submission.file && <div className="mt-3 flex flex-wrap gap-2"><FilePreview fallbackName={`pengumpulan-${submission.id}`} name={`File jawaban · ${submission.siswa?.nama ?? 'siswa'}`} url={`/pengumpulan/${submission.id}/download`} /><Button onClick={() => void download(`/pengumpulan/${submission.id}/download`, `pengumpulan-${submission.id}`)} size="small" variant="secondary"><FileText aria-hidden="true" className="size-4" />Unduh file jawaban</Button></div>}
            <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-end">
              <Input id={`teacher-grade-${submission.id}`} label={`Nilai (maks. ${task.nilai_maks})`} max={task.nilai_maks} min={0} onChange={(event) => setGrades((current) => ({ ...current, [submission.id]: { ...value, nilai: event.target.value } }))} type="number" value={value.nilai} />
              <Input id={`teacher-feedback-${submission.id}`} label="Catatan untuk siswa (opsional)" onChange={(event) => setGrades((current) => ({ ...current, [submission.id]: { ...value, catatan: event.target.value } }))} value={value.catatan} />
              <Button className="w-full sm:w-auto" disabled={savingId !== null} onClick={() => void gradeSubmission(submission)} size="small">{savingId === submission.id ? 'Menyimpan…' : isGraded ? 'Perbarui nilai' : 'Simpan nilai'}</Button>
            </div>
          </article>
        })}
      </div>}
    </Card>
  </div>
}
