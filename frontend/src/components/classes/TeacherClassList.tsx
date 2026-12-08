'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { apiRequest } from '@/lib/api'
import type { ApiList, Kelas } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import Table, { type TableColumn } from '@/components/ui/Table'
import { useAuth } from '@/lib/auth'

export default function TeacherClassList() {
  const { user } = useAuth()
  const [classes, setClasses] = useState<Kelas[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copyMessage, setCopyMessage] = useState('')
  const [editingClass, setEditingClass] = useState<Kelas | null>(null)
  const [className, setClassName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')

  const loadClasses = useCallback(async () => {
    setLoading(true)
    setError(null)
    setFormError('')
    try {
      const response = await apiRequest<ApiList<Kelas>>('/kelas')
      setClasses(response.data.filter((kelas) => kelas.guru_id === user?.id))
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Kelas tidak dapat dimuat.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => { void loadClasses() }, [loadClasses])

  async function copyClassCode(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopyMessage('Kode kelas disalin.')
    } catch {
      setCopyMessage('Browser tidak mengizinkan penyalinan kode.')
    }
  }

  function openEdit(kelas: Kelas) {
    setEditingClass(kelas)
    setClassName(kelas.nama)
    setDescription(kelas.deskripsi ?? '')
    setError(null)
    setNotice('')
  }

  async function saveClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingClass || saving) return
    const nama = className.trim()
    if (!nama) { setFormError('Nama kelas wajib diisi.'); return }
    setSaving(true)
    setFormError('')
    try {
      const response = await apiRequest<{ message: string; data: Kelas }>(`/kelas/${editingClass.id}`, {
        method: 'PUT', body: { nama, deskripsi: description.trim() || null },
      })
      setClasses((current) => current.map((kelas) => kelas.id === editingClass.id ? response.data : kelas))
      setNotice(response.message || 'Informasi kelas berhasil diperbarui.')
      setEditingClass(null)
    } catch (requestError) {
      setFormError(requestError instanceof Error ? requestError.message : 'Informasi kelas gagal disimpan.')
    } finally { setSaving(false) }
  }

  const columns: TableColumn<Kelas>[] = [
    { key: 'nama', header: 'Nama kelas', cell: (row) => row.nama },
    { key: 'deskripsi', header: 'Deskripsi', cell: (row) => row.deskripsi || '—' },
    { key: 'kode', header: 'Kode kelas', cell: (row) => <span className="font-mono font-semibold">{row.kode}</span> },
    { key: 'copy', header: 'Aksi', cell: (row) => <div className="flex flex-wrap gap-2"><Button disabled={row.guru_id !== user?.id} onClick={() => openEdit(row)} size="small" variant="secondary">Edit</Button><Button disabled={!row.kode} onClick={() => void copyClassCode(row.kode)} size="small" variant="quiet">Salin kode</Button></div> },
  ]

  return (
    <Card aria-label="Kelas yang ditugaskan kepada Guru" description="Perbarui nama dan deskripsi kelas yang diampu. Kode kelas hanya dapat dilihat dan disalin." title="Kelas yang diampu">
      {error && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><span>{error}</span><Button onClick={() => void loadClasses()} size="small" variant="secondary">Coba lagi</Button></div>}
      {notice && <p aria-live="polite" className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {loading ? <p className="py-8 text-center text-sm text-slate-500">Memuat kelas…</p> : <Table caption="Kelas yang ditugaskan kepada Guru" columns={columns} emptyMessage="Belum ada kelas yang ditugaskan." getRowKey={(row) => row.id} rows={classes} />}
      <p aria-live="polite" className="mt-3 min-h-5 text-sm text-slate-600">{copyMessage}</p>
      <Modal description="Hanya nama dan deskripsi yang dikirim. Kode dan guru pengampu tetap dikelola backend." footer={<><Button disabled={saving} onClick={() => setEditingClass(null)} variant="secondary">Batal</Button><Button disabled={saving} form="teacher-class-edit" type="submit">{saving ? 'Menyimpan…' : 'Simpan perubahan'}</Button></>} isOpen={Boolean(editingClass)} onClose={() => { if (!saving) setEditingClass(null) }} title="Edit informasi kelas">
        <form className="space-y-4" id="teacher-class-edit" onSubmit={saveClass}>
          <Input id="teacher-class-name" label="Nama kelas" onChange={(event) => setClassName(event.target.value)} required value={className} />
          <label className="block text-sm font-medium" htmlFor="teacher-class-description">Deskripsi<textarea className="mt-1 block min-h-24 w-full rounded-md border border-slate-300 p-3" id="teacher-class-description" onChange={(event) => setDescription(event.target.value)} value={description} /></label>
          {formError && <p aria-live="polite" className="rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">{formError}</p>}
          {editingClass && <p className="text-xs text-slate-500">Kode kelas: <span className="font-mono">{editingClass.kode}</span></p>}
        </form>
      </Modal>
    </Card>
  )
}
