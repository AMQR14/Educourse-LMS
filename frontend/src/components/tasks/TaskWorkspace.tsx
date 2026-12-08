'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ApiError, apiRequest, saveDownload } from '@/lib/api'
import type { ApiItem, ApiList, Kelas, Pengumpulan, Tugas } from '@/lib/lms'
import { formatDate } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import Table, { type TableColumn } from '@/components/ui/Table'

type TaskRow = Tugas & { namaKelas: string }
type TaskForm = { judul: string; deskripsi: string; deadline: string; nilai_maks: string }

const emptyForm: TaskForm = { judul: '', deskripsi: '', deadline: '', nilai_maks: '100' }

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) return error.message
  return error instanceof Error ? error.message : 'Permintaan tugas gagal.'
}

export default function TaskWorkspace({ role }: { role: 'guru' | 'siswa' }) {
  const isTeacher = role === 'guru'
  const [classes, setClasses] = useState<Kelas[]>([])
  const [tasks, setTasks] = useState<TaskRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [selected, setSelected] = useState<TaskRow | null>(null)
  const [taskDetail, setTaskDetail] = useState<Tugas | null>(null)
  const [submissions, setSubmissions] = useState<Pengumpulan[]>([])
  const [mySubmission, setMySubmission] = useState<Pengumpulan | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [working, setWorking] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editing, setEditing] = useState<TaskRow | null>(null)
  const [classId, setClassId] = useState('')
  const [form, setForm] = useState<TaskForm>(emptyForm)
  const [attachment, setAttachment] = useState<File | null>(null)
  const [answer, setAnswer] = useState('')
  const [submissionFile, setSubmissionFile] = useState<File | null>(null)
  const [gradeValues, setGradeValues] = useState<Record<number, { nilai: string; catatan: string }>>({})

  const loadTasks = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const classResponse = await apiRequest<ApiList<Kelas>>('/kelas')
      setClasses(classResponse.data)
      const resultLists = await Promise.all(classResponse.data.map(async (kelas) => {
        const response = await apiRequest<ApiList<Tugas>>(`/kelas/${kelas.id}/tugas`)
        return response.data.map((tugas) => ({ ...tugas, namaKelas: kelas.nama }))
      }))
      setTasks(resultLists.flat())
      setClassId((current) => current || classResponse.data[0]?.id.toString() || '')
    } catch (loadError) {
      setError(errorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadTasks() }, [loadTasks])

  async function openTask(row: TaskRow) {
    setSelected(row)
    setTaskDetail(null)
    setSubmissions([])
    setMySubmission(null)
    setError(null)
    setDetailLoading(true)
    try {
      const response = await apiRequest<ApiItem<Tugas>>(`/tugas/${row.id}`)
      setTaskDetail(response.data)
      if (isTeacher) {
        const submissionResponse = await apiRequest<ApiList<Pengumpulan>>(`/tugas/${row.id}/submissions`)
        setSubmissions(submissionResponse.data)
      } else {
        const submissionResponse = await apiRequest<ApiItem<Pengumpulan | null>>(`/tugas/${row.id}/submission`)
        setMySubmission(submissionResponse.data)
      }
    } catch (detailError) {
      setError(errorMessage(detailError))
    } finally {
      setDetailLoading(false)
    }
  }

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setAttachment(null)
    setError(null)
    setIsFormOpen(true)
  }

  function openEdit(task: TaskRow) {
    setEditing(task)
    setForm({ judul: task.judul, deskripsi: task.text ?? '', deadline: task.tenggat?.slice(0, 10) ?? '', nilai_maks: String(task.nilai_maks) })
    setAttachment(null)
    setError(null)
    setIsFormOpen(true)
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (working) return
    if (!editing && !classId) { setError('Pilih kelas terlebih dahulu.'); return }
    if (attachment && attachment.size > 10 * 1024 * 1024) { setError('Ukuran lampiran maksimal 10 MB.'); return }
    setWorking(true)
    setError(null)
    try {
      const fields = { judul: form.judul.trim(), deskripsi: form.deskripsi.trim() || null, deadline: form.deadline, nilai_maks: Number(form.nilai_maks) }
      if (editing) {
        if (attachment) {
          const body = new FormData()
          Object.entries(fields).forEach(([key, value]) => { if (value !== null) body.set(key, String(value)) })
          body.set('file', attachment)
          await apiRequest<ApiItem<Tugas>>(`/kelas/${editing.kelas_id}/tugas/${editing.id}`, { method: 'PUT', body })
        } else {
          await apiRequest<ApiItem<Tugas>>(`/kelas/${editing.kelas_id}/tugas/${editing.id}`, { method: 'PUT', body: fields })
        }
        setNotice('Tugas berhasil diperbarui.')
      } else {
        const body = new FormData()
        Object.entries(fields).forEach(([key, value]) => { if (value !== null) body.set(key, String(value)) })
        if (attachment) body.set('file', attachment)
        const response = await apiRequest<ApiItem<Tugas>>(`/kelas/${classId}/tugas`, { method: 'POST', body })
        setNotice(response.message ?? 'Tugas berhasil dibuat.')
      }
      setIsFormOpen(false)
      await loadTasks()
    } catch (saveError) {
      setError(errorMessage(saveError))
    } finally {
      setWorking(false)
    }
  }

  async function deleteTask(task: TaskRow) {
    if (!window.confirm(`Hapus tugas “${task.judul}”?`)) return
    setError(null)
    try {
      const response = await apiRequest<{ message: string }>(`/kelas/${task.kelas_id}/tugas/${task.id}`, { method: 'DELETE' })
      setNotice(response.message)
      if (selected?.id === task.id) setSelected(null)
      await loadTasks()
    } catch (deleteError) { setError(errorMessage(deleteError)) }
  }

  async function submitWork(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected || working) return
    if (!answer.trim() && !submissionFile) { setError('Isi jawaban atau pilih file pengumpulan.'); return }
    if (submissionFile && submissionFile.size > 10 * 1024 * 1024) { setError('Ukuran file pengumpulan maksimal 10 MB.'); return }
    setWorking(true)
    setError(null)
    try {
      const body = new FormData()
      if (answer.trim()) body.set('jawaban', answer.trim())
      if (submissionFile) body.set('file', submissionFile)
      const response = await apiRequest<ApiItem<Pengumpulan>>(`/tugas/${selected.id}/submit`, { method: 'POST', body })
      setMySubmission(response.data)
      setNotice(response.message ?? 'Pengumpulan berhasil dikirim.')
      setAnswer('')
      setSubmissionFile(null)
      const fileInput = document.getElementById('submission-file') as HTMLInputElement | null
      if (fileInput) fileInput.value = ''
    } catch (submitError) { setError(errorMessage(submitError)) }
    finally { setWorking(false) }
  }

  async function gradeSubmission(submission: Pengumpulan) {
    if (!selected) return
    const values = gradeValues[submission.id] ?? { nilai: '', catatan: '' }
    setWorking(true)
    setError(null)
    try {
      const result = await apiRequest<ApiItem<Pengumpulan>>(`/tugas/${selected.id}/submissions/${submission.id}/grade`, {
        method: 'PUT', body: { nilai: Number(values.nilai), catatan: values.catatan || null },
      })
      setSubmissions((current) => current.map((item) => item.id === result.data.id ? result.data : item))
      setNotice('Nilai pengumpulan berhasil disimpan.')
    } catch (gradeError) { setError(errorMessage(gradeError)) }
    finally { setWorking(false) }
  }

  async function downloadTask(task: TaskRow) {
    setError(null)
    try { await saveDownload(`/tugas/${task.id}/download`, `tugas-${task.id}`) }
    catch (downloadError) { setError(errorMessage(downloadError)) }
  }

  async function downloadSubmission(submission: Pengumpulan) {
    setError(null)
    try { await saveDownload(`/pengumpulan/${submission.id}/download`, `pengumpulan-${submission.id}`) }
    catch (downloadError) { setError(errorMessage(downloadError)) }
  }

  const columns: TableColumn<TaskRow>[] = [
    { key: 'judul', header: 'Judul tugas', cell: (row) => row.judul },
    { key: 'kelas', header: 'Kelas', cell: (row) => row.namaKelas },
    { key: 'deadline', header: 'Tenggat', cell: (row) => formatDate(row.tenggat) },
    { key: 'maks', header: 'Nilai maksimal', cell: (row) => row.nilai_maks },
    { key: 'aksi', header: 'Aksi', cell: (row) => <div className="flex flex-wrap gap-2"><Button onClick={() => void openTask(row)} size="small" variant="secondary">Detail</Button>{isTeacher && <><Button onClick={() => openEdit(row)} size="small" variant="quiet">Edit</Button><Button onClick={() => void deleteTask(row)} size="small" variant="quiet">Hapus</Button></>}</div> },
  ]

  return (
    <div className="space-y-5">
      {error && <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      {notice && <p aria-live="polite" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {isTeacher && <Card description="Tugas disimpan ke kelas yang dipilih." headerAction={<Button onClick={openCreate}>Buat tugas</Button>} title="Kelola tugas">
        <label className="block max-w-md text-sm font-medium text-slate-800" htmlFor="task-class">Kelas
          <select className="mt-1.5 block min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" id="task-class" onChange={(event) => setClassId(event.target.value)} value={classId}><option value="">Pilih kelas</option>{classes.map((kelas) => <option key={kelas.id} value={kelas.id}>{kelas.nama}</option>)}</select>
        </label>
      </Card>}
      <Card aria-label="Daftar tugas" title={isTeacher ? 'Daftar tugas' : 'Tugas dari kelas saya'}>
        {loading ? <p className="py-8 text-center text-sm text-slate-500">Memuat tugas…</p> : <Table caption="Daftar tugas" columns={columns} emptyMessage="Belum ada tugas." getRowKey={(row) => row.id} rows={tasks} />}
      </Card>

      <Modal description="Field dan file dikirim sesuai kontrak API tugas." footer={(
        <><Button disabled={working} onClick={() => setIsFormOpen(false)} variant="secondary">Batal</Button><Button disabled={working} form="task-form" type="submit">{working ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Buat tugas'}</Button></>
      )} isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} title={editing ? 'Edit tugas' : 'Buat tugas'}>
        <form className="space-y-4" id="task-form" onSubmit={saveTask}>
          {!editing && <label className="block text-sm font-medium text-slate-800" htmlFor="task-form-class">Kelas<select className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 px-3" id="task-form-class" onChange={(event) => setClassId(event.target.value)} required value={classId}><option value="">Pilih kelas</option>{classes.map((kelas) => <option key={kelas.id} value={kelas.id}>{kelas.nama}</option>)}</select></label>}
          <Input id="task-title" label="Judul" onChange={(event) => setForm({ ...form, judul: event.target.value })} required value={form.judul} />
          <label className="block text-sm font-medium" htmlFor="task-description">Deskripsi (opsional)<textarea className="mt-1 block min-h-24 w-full rounded-md border border-slate-300 p-3" id="task-description" onChange={(event) => setForm({ ...form, deskripsi: event.target.value })} value={form.deskripsi} /></label>
          <Input id="task-deadline" label="Tenggat" onChange={(event) => setForm({ ...form, deadline: event.target.value })} required type="date" value={form.deadline} />
          <Input id="task-max-score" label="Nilai maksimal (1–1000)" max={1000} min={1} onChange={(event) => setForm({ ...form, nilai_maks: event.target.value })} required type="number" value={form.nilai_maks} />
          <label className="block text-sm font-medium" htmlFor="task-attachment">{editing ? 'Ganti lampiran (opsional, maks. 10 MB)' : 'Lampiran (opsional, maks. 10 MB)'}<input className="mt-1 block w-full text-sm" id="task-attachment" onChange={(event) => setAttachment(event.target.files?.[0] ?? null)} type="file" /></label>
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        </form>
      </Modal>

      <Modal description={selected?.namaKelas ?? 'Detail tugas'} footer={<Button onClick={() => setSelected(null)} variant="secondary">Tutup</Button>} isOpen={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.judul ?? 'Detail tugas'}>
        {detailLoading ? <p>Memuat detail tugas…</p> : taskDetail && <div className="space-y-4">
          <p className="whitespace-pre-wrap text-sm text-slate-700">{taskDetail.text || 'Tidak ada deskripsi.'}</p>
          <p className="text-sm text-slate-600">Tenggat: {formatDate(taskDetail.tenggat)} · Nilai maksimal: {taskDetail.nilai_maks}</p>
          {taskDetail.file && <Button onClick={() => selected && void downloadTask(selected)} size="small" variant="secondary">Unduh lampiran tugas</Button>}
          {isTeacher ? <section className="space-y-3 border-t pt-4"><h3 className="font-semibold">Pengumpulan siswa ({submissions.length})</h3>{submissions.length === 0 ? <p className="text-sm text-slate-500">Belum ada pengumpulan.</p> : submissions.map((submission) => {
            const values = gradeValues[submission.id] ?? { nilai: submission.nilai === null ? '' : String(submission.nilai), catatan: submission.catatan ?? '' }
            return <article className="rounded-lg border border-slate-200 p-3" key={submission.id}><p className="font-medium">{submission.siswa?.nama ?? `Siswa #${submission.user_id}`}</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{submission.jawaban || 'Tidak ada jawaban teks.'}</p><p className="mt-1 text-xs text-slate-500">{submission.submitted_at ? formatDate(submission.submitted_at) : 'Belum dikirim'}{submission.terlambat ? ' · Terlambat' : ''}</p>{submission.file && <Button className="mt-2" onClick={() => void downloadSubmission(submission)} size="small" variant="secondary">Unduh file jawaban</Button>}<div className="mt-3 grid gap-2 sm:grid-cols-[8rem_1fr_auto]"><Input id={`grade-${submission.id}`} label={`Nilai (maks. ${selected?.nilai_maks})`} max={selected?.nilai_maks} min={0} onChange={(event) => setGradeValues((current) => ({ ...current, [submission.id]: { ...values, nilai: event.target.value } }))} type="number" value={values.nilai} /><Input id={`feedback-${submission.id}`} label="Catatan" onChange={(event) => setGradeValues((current) => ({ ...current, [submission.id]: { ...values, catatan: event.target.value } }))} value={values.catatan} /><Button className="self-end" disabled={working || !values.nilai} onClick={() => void gradeSubmission(submission)} size="small">Simpan nilai</Button></div></article>
          })}</section> : <section className="space-y-3 border-t pt-4"><h3 className="font-semibold">Pengumpulan saya</h3>{mySubmission ? <div className="rounded-lg bg-slate-50 p-3 text-sm"><p>Status: {mySubmission.nilai !== null ? 'Sudah dinilai' : mySubmission.terlambat ? 'Terkumpul terlambat' : 'Sudah terkumpul'}</p><p>Waktu: {formatDate(mySubmission.submitted_at)}</p><p>Nilai: {mySubmission.nilai ?? 'Belum dinilai'}</p>{mySubmission.catatan && <p>Catatan Guru: {mySubmission.catatan}</p>}{mySubmission.file && <Button className="mt-2" onClick={() => void downloadSubmission(mySubmission)} size="small" variant="secondary">Unduh file saya</Button>}</div> : <p className="text-sm text-slate-500">Tugas belum dikumpulkan.</p>}<form className="space-y-3" onSubmit={submitWork}><label className="block text-sm font-medium" htmlFor="task-answer">Jawaban<textarea className="mt-1 block min-h-24 w-full rounded-md border border-slate-300 p-3" id="task-answer" onChange={(event) => setAnswer(event.target.value)} value={answer} /></label><label className="block text-sm font-medium" htmlFor="submission-file">File jawaban (opsional, maks. 10 MB)<input className="mt-1 block w-full text-sm" id="submission-file" onChange={(event) => setSubmissionFile(event.target.files?.[0] ?? null)} type="file" /></label><Button disabled={working} type="submit">{working ? 'Mengirim…' : mySubmission ? 'Kirim ulang' : 'Kumpulkan tugas'}</Button></form></section>}
        </div>}
      </Modal>
    </div>
  )
}
