'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { CalendarClock, CheckCircle2, ClipboardList, Clock3, Download, FileText, GraduationCap, LoaderCircle } from 'lucide-react'
import { ApiError, apiRequest, saveDownload } from '@/lib/api'
import type { ApiItem, Kelas, Pengumpulan, Tugas } from '@/lib/lms'
import { formatDate } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { LoadingSkeleton, SkeletonBlock } from '@/components/ui/Skeleton'
import FileUploadField, { FilePreview } from '@/components/ui/FileUploadField'
import { BackLink } from '@/components/ui/BackLink'

type TaskDetails = Tugas & { kelas?: Pick<Kelas, 'id' | 'nama' | 'guru_id'> }

function messageFrom(error: unknown): string {
  return error instanceof ApiError ? error.message : error instanceof Error ? error.message : 'Tugas gagal dimuat.'
}

export default function StudentTaskSubmissionPage({ taskId }: { taskId: number }) {
  const [task, setTask] = useState<TaskDetails | null>(null)
  const [submission, setSubmission] = useState<Pengumpulan | null>(null)
  const [answer, setAnswer] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [taskResponse, submissionResponse] = await Promise.all([
        apiRequest<ApiItem<TaskDetails>>(`/tugas/${taskId}`),
        apiRequest<ApiItem<Pengumpulan | null>>(`/tugas/${taskId}/submission`),
      ])
      setTask(taskResponse.data)
      setSubmission(submissionResponse.data)
      setAnswer(submissionResponse.data?.jawaban ?? '')
    } catch (loadError) {
      setError(messageFrom(loadError))
    } finally {
      setLoading(false)
    }
  }, [taskId])

  useEffect(() => { void load() }, [load])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!task || saving) return
    if (!answer.trim() && !file) {
      setError('Tulis jawaban atau pilih file sebelum mengumpulkan tugas.')
      return
    }
    if (file && file.size > 10 * 1024 * 1024) {
      setError('Ukuran file maksimal 10 MB.')
      return
    }

    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const body = new FormData()
      if (answer.trim()) body.set('jawaban', answer.trim())
      if (file) body.set('file', file)
      const result = await apiRequest<ApiItem<Pengumpulan>>(`/tugas/${task.id}/submit`, { method: 'POST', body })
      setSubmission(result.data)
      setAnswer(result.data.jawaban ?? '')
      setFile(null)
      const input = document.getElementById('task-answer-file') as HTMLInputElement | null
      if (input) input.value = ''
      setNotice(result.message ?? 'Tugas berhasil dikumpulkan.')
    } catch (submitError) {
      setError(messageFrom(submitError))
    } finally {
      setSaving(false)
    }
  }

  async function download(path: string, name: string) {
    try {
      await saveDownload(path, name)
    } catch (downloadError) {
      setError(messageFrom(downloadError))
    }
  }

  if (loading) return <div className="mx-auto max-w-4xl space-y-5">
    <LoadingSkeleton className="space-y-5" label="Memuat halaman pengumpulan tugas">
      <SkeletonBlock className="h-5 w-40" />
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="flex items-start gap-4"><SkeletonBlock className="size-12 shrink-0 rounded-xl" /><div className="flex-1"><SkeletonBlock className="h-4 w-32" /><SkeletonBlock className="mt-3 h-7 w-2/3" /><SkeletonBlock className="mt-3 h-4 w-36" /></div><SkeletonBlock className="h-7 w-32 rounded-full" /></div><div className="mt-6 grid gap-3 sm:grid-cols-2"><SkeletonBlock className="h-20 rounded-xl" /><SkeletonBlock className="h-20 rounded-xl" /></div></section>
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 px-5 py-4"><SkeletonBlock className="h-5 w-40" /><SkeletonBlock className="mt-2 h-4 w-64" /></div><div className="space-y-3 p-5"><SkeletonBlock className="h-4 w-full" /><SkeletonBlock className="h-4 w-5/6" /><SkeletonBlock className="mt-4 h-10 w-36 rounded-full" /></div></section>
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 px-5 py-4"><SkeletonBlock className="h-5 w-44" /><SkeletonBlock className="mt-2 h-4 w-56" /></div><div className="space-y-4 p-5"><SkeletonBlock className="h-4 w-40" /><SkeletonBlock className="h-40 w-full rounded-xl" /><SkeletonBlock className="h-14 w-full rounded-xl" /><div className="flex justify-end"><SkeletonBlock className="h-11 w-40 rounded-full" /></div></div></section>
    </LoadingSkeleton>
  </div>

  if (!task) return <div className="mx-auto max-w-4xl space-y-4"><p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{error ?? 'Tugas tidak ditemukan atau kamu tidak memiliki akses.'}</p><div className="flex flex-wrap gap-2"><Button onClick={() => void load()} size="small" variant="secondary">Coba lagi</Button><BackLink href="/siswa/tugas">Kembali ke tugas</BackLink></div></div>

  const graded = submission?.nilai !== null && submission?.nilai !== undefined
  const dueDate = task.tenggat ? new Date(task.tenggat) : null
  const isPastDue = dueDate !== null && dueDate.getTime() < Date.now()
  const status = graded ? 'Sudah dinilai' : submission ? submission.terlambat ? 'Terkumpul terlambat' : 'Sudah dikumpulkan' : isPastDue ? 'Tenggat lewat' : 'Belum dikumpulkan'
  const statusClass = graded || status === 'Sudah dikumpulkan' ? 'bg-emerald-50 text-emerald-800' : status.includes('terlambat') || status === 'Tenggat lewat' ? 'bg-amber-50 text-amber-800' : 'bg-blue-50 text-blue-800'

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <BackLink href="/siswa/tugas">Kembali ke daftar tugas</BackLink>
      {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      {notice && <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{notice}</p>}
      {saving && <p className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900" role="status"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />Pengumpulan sedang dikirim. Jangan tutup halaman ini dulu.</p>}

      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-800"><ClipboardList aria-hidden="true" className="size-6" /></span><div><p className="text-sm font-semibold text-teal-800">Pengumpulan tugas</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{task.judul}</h1><Link className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-teal-800 hover:underline" href={task.kelas ? `/siswa/kelas/${task.kelas.id}` : '/siswa/kelas'}><GraduationCap aria-hidden="true" className="size-4" />{task.kelas?.nama ?? 'Kelas'}</Link></div></div>
          <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusClass}`}>{status}</span>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4"><CalendarClock aria-hidden="true" className="mt-0.5 size-5 text-slate-500" /><div><p className="text-xs font-medium text-slate-500">Batas pengumpulan</p><p className="mt-1 font-semibold text-slate-900">{formatDate(task.tenggat)}</p>{isPastDue && !submission && <p className="mt-1 text-xs text-amber-800">Tenggat sudah lewat. Tugas masih dapat dikirim.</p>}</div></div>
          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4"><CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 text-slate-500" /><div><p className="text-xs font-medium text-slate-500">Nilai maksimal</p><p className="mt-1 font-semibold text-slate-900">{task.nilai_maks} poin</p></div></div>
        </div>
      </header>

      <Card title="Instruksi tugas" description="Baca instruksi dan lampiran sebelum mengirim jawaban.">
        <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{task.text || 'Guru belum menambahkan instruksi khusus.'}</p>
        {task.file && <div className="mt-4 flex flex-wrap gap-2"><FilePreview fallbackName={`lampiran-${task.judul}`} name={`Lampiran · ${task.judul}`} url={`/tugas/${task.id}/download`} /><Button onClick={() => void download(`/tugas/${task.id}/download`, `lampiran-${task.judul}`)} size="small" variant="secondary"><Download aria-hidden="true" className="size-4" />Unduh lampiran</Button></div>}
      </Card>

      {submission && <Card title="Pengumpulan terakhir" description="Jawaban yang saat ini tersimpan untuk tugas ini.">
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600"><span className="inline-flex items-center gap-2"><Clock3 aria-hidden="true" className="size-4" />Dikirim {formatDate(submission.submitted_at)}</span>{submission.nilai !== null && <span className="font-semibold text-emerald-800">Nilai {submission.nilai} / {task.nilai_maks}</span>}</div>
        {submission.jawaban && <div className="mt-4 rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Jawaban tersimpan</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{submission.jawaban}</p></div>}
        {submission.file && <div className="mt-4 flex flex-wrap gap-2"><FilePreview fallbackName={`jawaban-${task.judul}`} name={`File jawaban · ${task.judul}`} url={`/pengumpulan/${submission.id}/download`} /><Button onClick={() => void download(`/pengumpulan/${submission.id}/download`, `jawaban-${task.judul}`)} size="small" variant="secondary"><FileText aria-hidden="true" className="size-4" />Unduh file jawaban</Button></div>}
        {submission.catatan && <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-blue-800">Catatan guru</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{submission.catatan}</p></div>}
      </Card>}

      <Card title={graded ? 'Tugas sudah dinilai' : submission ? 'Perbarui pengumpulan' : 'Kirim jawaban'} description={graded ? 'Pengumpulan yang telah dinilai tidak dapat dikirim ulang.' : 'Kamu dapat menulis jawaban, melampirkan file, atau mengirim keduanya.'}>
        {graded ? <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">Pengumpulan sudah dinilai oleh guru. Lihat nilai dan catatan di bagian atas.</p> : <form aria-busy={saving} className="space-y-5" onSubmit={submit}>
          <label className="block text-sm font-semibold text-slate-800" htmlFor="task-answer">Jawaban tertulis <span className="font-normal text-slate-500">(opsional jika melampirkan file)</span><textarea className="mt-2 block min-h-40 w-full rounded-xl border border-slate-300 bg-white p-4 font-normal leading-6 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20" id="task-answer" onChange={(event) => setAnswer(event.target.value)} placeholder="Tulis jawabanmu di sini…" value={answer} /></label>
          <FileUploadField accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.jpg,.jpeg,.png" file={file} hint={submission?.file ? 'File tersimpan tetap dilampirkan saat mengirim jawaban tertulis. Untuk mengirim ulang file saja, pilih file itu kembali.' : undefined} id="task-answer-file" label="Lampiran jawaban (opsional, maks. 10 MB)" onChange={setFile} />
          {file && <p className="rounded-lg bg-teal-50 p-3 text-sm text-teal-900">File dipilih: <strong>{file.name}</strong> · {(file.size / (1024 * 1024)).toFixed(1)} MB</p>}
          <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center"><p className="text-xs text-slate-500">Pastikan jawaban dan file sudah benar sebelum dikirim.</p><Button className="w-full sm:w-auto" disabled={saving} type="submit">{saving && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}{saving ? 'Mengirim jawaban…' : submission ? 'Simpan dan kirim ulang' : 'Kirim tugas'}</Button></div>
        </form>}
      </Card>
    </div>
  )
}
