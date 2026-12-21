'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { FileText, Pencil, Plus, Trash2 } from 'lucide-react'
import { apiRequest } from '@/lib/api'
import type { ApiItem, ApiList, Kelas, UploadMateri } from '@/lib/lms'
import { formatDate } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { useConfirm } from '@/components/ui/ConfirmDialogProvider'
import Input from '@/components/ui/Input'
import { CardGridSkeleton } from '@/components/ui/Skeleton'
import FileUploadField, { FilePreview } from '@/components/ui/FileUploadField'
import Modal from '@/components/ui/Modal'
import SelectField from '@/components/ui/SelectField'

type MaterialRow = UploadMateri & { namaKelas: string }

function fileType(row: MaterialRow): string | null {
  if (!row.file) return null
  const extension = row.file.split('.').pop()?.toUpperCase()
  if (extension && extension.length <= 6) return extension
  return row.mime_type?.split('/').pop()?.replaceAll('.', ' ').toUpperCase() ?? 'FILE'
}

function fileSize(bytes: number | null): string | null {
  if (!bytes) return null
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function MaterialWorkspace({ role }: { role: 'guru' | 'siswa' }) {
  const confirm = useConfirm()
  const isTeacher = role === 'guru'
  const [rows, setRows] = useState<MaterialRow[]>([])
  const [classes, setClasses] = useState<Kelas[]>([])
  const [selectedClass, setSelectedClass] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<MaterialRow | null>(null)

  const loadMaterials = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const classResponse = await apiRequest<ApiList<Kelas>>('/kelas')
      setClasses(classResponse.data)
      const results = await Promise.all(classResponse.data.map(async (kelas) => {
        const response = await apiRequest<{ data: UploadMateri[] }>(`/kelas/${kelas.id}/uploads`)
        return response.data.map((upload) => ({ ...upload, namaKelas: kelas.nama }))
      }))
      setRows(results.flat())
      setSelectedClass((current) => current || classResponse.data[0]?.id.toString() || '')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Materi tidak dapat dimuat.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadMaterials() }, [loadMaterials])

  async function uploadMaterial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    if (!selectedClass) { setError('Pilih kelas terlebih dahulu.'); return }
    if (!file && !description.trim() && !editing?.file) { setError('Tambahkan isi materi atau pilih file lampiran.'); return }
    if (file && file.size > 20 * 1024 * 1024) { setError('Ukuran file maksimal 20 MB.'); return }
    setSubmitting(true)
    setError(null)
    setNotice('')
    try {
      const formData = new FormData()
      formData.set('judul', title.trim())
      formData.set('text', description.trim())
      if (file) formData.set('file', file)
      if (editing) formData.set('_method', 'PUT')
      const result = editing
        ? await apiRequest<ApiItem<UploadMateri>>(`/uploads/${editing.id}`, { method: 'POST', body: formData })
        : await apiRequest<ApiItem<UploadMateri>>(`/kelas/${selectedClass}/uploads`, { method: 'POST', body: formData })
      setNotice(result.message ?? (editing ? 'Materi berhasil diperbarui.' : 'Materi berhasil diunggah.'))
      setTitle('')
      setDescription('')
      setFile(null)
      setEditing(null)
      setCreateOpen(false)
      const fileInput = document.getElementById('material-file') as HTMLInputElement | null
      if (fileInput) fileInput.value = ''
      await loadMaterials()
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Materi belum berhasil diunggah.')
    } finally {
      setSubmitting(false)
    }
  }

  function openCreate() {
    setEditing(null)
    setTitle('')
    setDescription('')
    setFile(null)
    setError(null)
    setCreateOpen(true)
  }

  function openEdit(row: MaterialRow) {
    setEditing(row)
    setSelectedClass(row.kelas_id.toString())
    setTitle(row.judul)
    setDescription(row.text ?? '')
    setFile(null)
    setError(null)
    setCreateOpen(true)
  }

  async function deleteMaterial(row: MaterialRow) {
    if (!await confirm({
      title: 'Hapus materi?',
      message: `Materi “${row.judul}” akan dihapus.`,
      confirmLabel: 'Hapus materi',
      tone: 'danger',
    })) return
    setError(null)
    setNotice('')
    try {
      const result = await apiRequest<{ message: string }>(`/uploads/${row.id}`, { method: 'DELETE' })
      setNotice(result.message)
      await loadMaterials()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Materi belum berhasil dihapus.')
    }
  }

  const filteredRows = rows.filter((row) => (
    (!classFilter || row.kelas_id.toString() === classFilter) &&
    `${row.judul} ${row.text ?? ''}`.toLowerCase().includes(search.trim().toLowerCase())
  ))

  return (
    <div className="space-y-5">
      {error && <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      {notice && <p aria-live="polite" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <Card aria-label="Daftar materi" description={isTeacher ? 'Materi teks dan lampiran untuk kelas yang Anda ampu.' : 'Materi teks dan lampiran dari kelas yang kamu ikuti.'} headerAction={isTeacher ? <Button onClick={openCreate}><Plus aria-hidden="true" className="size-4" />Buat materi</Button> : undefined} title="Daftar materi">
        <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_14rem]">
          <Input id="material-search" label="Cari materi" onChange={(event) => setSearch(event.target.value)} placeholder="Judul atau keterangan" value={search} />
          <label className="block text-sm font-medium text-slate-800" htmlFor="material-filter-class">Filter kelas<SelectField className="mt-1.5" id="material-filter-class" onChange={setClassFilter} options={[{ value: '', label: 'Semua kelas' }, ...classes.map((kelas) => ({ value: String(kelas.id), label: kelas.nama }))]} value={classFilter} /></label>
        </div>
        {loading ? <CardGridSkeleton count={3} label="Memuat materi" cardClassName="flex min-h-64 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" /> : filteredRows.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center"><FileText aria-hidden="true" className="mx-auto size-8 text-slate-400" /><p className="mt-3 font-medium text-slate-700">{rows.length ? 'Tidak ada materi yang cocok' : 'Belum ada materi'}</p><p className="mt-1 text-sm text-slate-500">{rows.length ? 'Ubah pencarian atau filter untuk melihat hasil lainnya.' : isTeacher ? 'Unggah materi pertama untuk kelas Anda.' : 'Materi dari Guru akan muncul di sini.'}</p></div> : (
          <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredRows.map((row) => (
              <article className="flex min-h-64 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-teal-200 hover:shadow-md" key={row.id}>
                <div className="flex items-start justify-between gap-3 p-5 pb-0">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-800"><FileText aria-hidden="true" className="size-5" /></span>
                  <div className="flex max-w-[70%] flex-col items-end gap-1.5"><span className="max-w-full truncate rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{row.namaKelas}</span><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Tersedia</span></div>
                </div>
                <div className="flex flex-1 flex-col p-5 pt-4">
                  <h3 className="line-clamp-2 text-lg font-bold leading-6 text-slate-900">{row.judul}</h3>
                  <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-5 text-slate-600">{row.text || (row.file ? 'Materi ini tersedia sebagai lampiran.' : 'Materi tanpa isi.')}</p>
                  {row.file && <div className="mt-3 flex flex-wrap gap-2"><span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-800">{fileType(row)}</span>{fileSize(row.ukuran) && <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">{fileSize(row.ukuran)}</span>}</div>}
                  <div className="mt-auto pt-4">
                    <div className="mb-3 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-slate-500"><span>{row.pengunggah?.nama ?? 'Guru'}</span><time dateTime={row.created_at}>{formatDate(row.created_at)}</time></div>
                    <div className={`grid gap-2 border-t border-slate-100 pt-3 ${isTeacher ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <Link className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-base font-medium text-slate-800 transition hover:bg-slate-50" href={`/${role}/materi/${row.id}`}>Buka materi</Link>
                      {isTeacher && <Button className="w-full text-base" onClick={() => openEdit(row)} size="small" variant="secondary"><Pencil aria-hidden="true" className="size-4" />Edit</Button>}
                      {isTeacher && <Button className="justify-self-start" aria-label={`Hapus materi ${row.judul}`} onClick={() => void deleteMaterial(row)} size="small" variant="quiet"><Trash2 aria-hidden="true" className="size-4" />Hapus</Button>}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>
      {isTeacher && <Modal description={editing ? 'Perbarui isi materi atau ganti lampirannya.' : 'Tulis materi untuk siswa dan tambahkan file jika diperlukan.'} footer={<><Button disabled={submitting} onClick={() => setCreateOpen(false)} variant="secondary">Batal</Button><Button disabled={submitting || (!editing && classes.length === 0)} form="material-create-form" type="submit">{submitting ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Terbitkan materi'}</Button></>} isOpen={createOpen} onClose={() => { if (!submitting) setCreateOpen(false) }} title={editing ? 'Edit materi' : 'Buat materi'}>
        <form className="space-y-4" id="material-create-form" onSubmit={uploadMaterial}>
          {!editing && (
            <label className="block text-sm font-medium text-slate-800" htmlFor="material-class">
              Kelas
              <SelectField
                className="mt-1.5"
                id="material-class"
                onChange={setSelectedClass}
                options={[
                  { value: '', label: 'Pilih kelas' },
                  ...classes.map((kelas) => ({ value: String(kelas.id), label: kelas.nama })),
                ]}
                required
                value={selectedClass}
              />
            </label>
          )}
          <Input id="material-title" label="Judul materi" onChange={(event) => setTitle(event.target.value)} required value={title} />
          <label className="block text-sm font-medium text-slate-800" htmlFor="material-text">Isi materi <span className="font-normal text-slate-500">(opsional jika melampirkan file)</span><textarea className="mt-1.5 block min-h-40 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm leading-6 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20" id="material-text" onChange={(event) => setDescription(event.target.value)} placeholder="Tulis materi pembelajaran di sini…" value={description} /></label>
          {editing?.file && !file && <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3"><span className="text-sm text-slate-600">Lampiran saat ini</span><FilePreview fallbackName={`materi-${editing.id}`} name={`Lampiran · ${editing.judul}`} url={`/uploads/${editing.id}/download`} /></div>}
          <FileUploadField accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.jpg,.jpeg,.png" file={file} hint={editing?.file ? 'Opsional. Pilih file hanya jika ingin mengganti lampiran saat ini. Maksimal 20 MB.' : 'Opsional, maksimal 20 MB.'} id="material-file" label={editing?.file ? 'Ganti lampiran' : 'Lampiran'} onChange={setFile} />
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        </form>
      </Modal>}
    </div>
  )
}
