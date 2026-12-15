'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Download, FileText, Trash2 } from 'lucide-react'
import { ApiError, apiRequest, saveDownload } from '@/lib/api'
import type { ApiItem, ApiList, Kelas, UploadMateri } from '@/lib/lms'
import { formatDate } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { useConfirm } from '@/components/ui/ConfirmDialogProvider'
import Input from '@/components/ui/Input'
import { CardGridSkeleton } from '@/components/ui/Skeleton'

type MaterialRow = UploadMateri & { namaKelas: string }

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
  const [downloadingId, setDownloadingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [search, setSearch] = useState('')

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
    if (!file) { setError('Pilih file materi yang akan diunggah.'); return }
    if (file.size > 20 * 1024 * 1024) { setError('Ukuran file maksimal 20 MB.'); return }
    setSubmitting(true)
    setError(null)
    setNotice('')
    try {
      const formData = new FormData()
      formData.set('judul', title.trim())
      if (description.trim()) formData.set('text', description.trim())
      formData.set('file', file)
      const result = await apiRequest<ApiItem<UploadMateri>>(`/kelas/${selectedClass}/uploads`, { method: 'POST', body: formData })
      setNotice(result.message ?? 'Materi berhasil diunggah.')
      setTitle('')
      setDescription('')
      setFile(null)
      const fileInput = document.getElementById('material-file') as HTMLInputElement | null
      if (fileInput) fileInput.value = ''
      await loadMaterials()
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Materi belum berhasil diunggah.')
    } finally {
      setSubmitting(false)
    }
  }

  async function downloadMaterial(row: MaterialRow) {
    setDownloadingId(row.id)
    setError(null)
    try {
      await saveDownload(`/uploads/${row.id}/download`, row.file.split('/').pop() || `materi-${row.id}`)
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : 'File materi tidak dapat diunduh.')
    } finally {
      setDownloadingId(null)
    }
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
      {isTeacher && <Card description="File wajib diunggah; ukuran maksimal 20 MB." title="Unggah materi">
        <form className="grid gap-4 md:grid-cols-2" onSubmit={uploadMaterial}>
          <label className="block text-sm font-medium text-slate-800" htmlFor="material-class">Kelas
            <select className="mt-1.5 block min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" id="material-class" onChange={(event) => setSelectedClass(event.target.value)} required value={selectedClass}><option value="">Pilih kelas</option>{classes.map((kelas) => <option key={kelas.id} value={kelas.id}>{kelas.nama}</option>)}</select>
          </label>
          <Input id="material-title" label="Judul materi" onChange={(event) => setTitle(event.target.value)} required value={title} />
          <label className="block text-sm font-medium text-slate-800 md:col-span-2" htmlFor="material-text">Keterangan (opsional)<textarea className="mt-1.5 block min-h-20 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" id="material-text" onChange={(event) => setDescription(event.target.value)} value={description} /></label>
          <label className="block text-sm font-medium text-slate-800 md:col-span-2" htmlFor="material-file">File materi<input className="mt-1.5 block w-full text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-medium file:text-blue-800" id="material-file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required type="file" /></label>
          <div className="md:col-span-2"><Button disabled={submitting || classes.length === 0} type="submit">{submitting ? 'Mengunggah…' : 'Unggah materi'}</Button></div>
        </form>
      </Card>}
      <Card aria-label="Daftar materi" description={isTeacher ? 'Materi yang diunggah ke kelas yang diampu.' : 'Materi dari kelas yang kamu ikuti.'} title="Daftar materi">
        <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_14rem]">
          <Input id="material-search" label="Cari materi" onChange={(event) => setSearch(event.target.value)} placeholder="Judul atau keterangan" value={search} />
          <label className="block text-sm font-medium text-slate-800" htmlFor="material-filter-class">Filter kelas<select className="mt-1.5 block min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" id="material-filter-class" onChange={(event) => setClassFilter(event.target.value)} value={classFilter}><option value="">Semua kelas</option>{classes.map((kelas) => <option key={kelas.id} value={kelas.id}>{kelas.nama}</option>)}</select></label>
        </div>
        {loading ? <CardGridSkeleton count={3} label="Memuat materi" cardClassName="flex min-h-52 flex-col rounded-lg border border-slate-200 bg-white p-4 shadow-sm" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" /> : filteredRows.length === 0 ? <div className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center"><FileText aria-hidden="true" className="mx-auto size-8 text-slate-400" /><p className="mt-3 font-medium text-slate-700">{rows.length ? 'Tidak ada materi yang cocok' : 'Belum ada materi'}</p><p className="mt-1 text-sm text-slate-500">{rows.length ? 'Ubah pencarian atau filter untuk melihat hasil lainnya.' : isTeacher ? 'Unggah materi pertama untuk kelas Anda.' : 'Materi dari Guru akan muncul di sini.'}</p></div> : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredRows.map((row) => (
              <article className="flex min-h-52 flex-col rounded-lg border border-slate-200 p-4" key={row.id}>
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-lg bg-teal-50 text-teal-700"><FileText aria-hidden="true" className="size-5" /></span>
                  <div className="flex flex-col items-end gap-1">{isTeacher ? <span className="max-w-32 truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{row.namaKelas}</span> : <Link className="max-w-32 truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-teal-800" href={`/siswa/kelas/${row.kelas_id}`}>{row.namaKelas}</Link>}<span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">Tersedia</span></div>
                </div>
                <h3 className="mt-4 font-bold text-slate-900">{row.judul}</h3>
                <p className="mt-2 line-clamp-3 text-sm leading-5 text-slate-600">{row.text || 'Tidak ada keterangan tambahan.'}</p>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500"><span>Oleh {row.pengunggah?.nama ?? 'Guru'}</span><span>{formatDate(row.created_at)}</span><span className="uppercase">{row.mime_type?.split('/').pop() || row.file.split('.').pop() || 'file'}</span></div>
                <div className="mt-auto flex gap-2 pt-5">
                  <Button disabled={downloadingId === row.id} onClick={() => void downloadMaterial(row)} size="small" variant="secondary"><Download aria-hidden="true" className="size-4" />{downloadingId === row.id ? 'Mengunduh…' : 'Unduh'}</Button>
                  {isTeacher && <Button aria-label={`Hapus materi ${row.judul}`} onClick={() => void deleteMaterial(row)} size="small" variant="quiet"><Trash2 aria-hidden="true" className="size-4" />Hapus</Button>}
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
