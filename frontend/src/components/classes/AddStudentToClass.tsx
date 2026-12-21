'use client'

import { useState, type FormEvent } from 'react'
import { UserPlus } from 'lucide-react'
import { apiRequest } from '@/lib/api'
import type { ApiList, UserRecord } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import SelectField from '@/components/ui/SelectField'

type Student = Pick<UserRecord, 'id' | 'nama' | 'email' | 'nis'>

type Props = {
  classId: number
  onAdded?: (student: Student) => void
}

export default function AddStudentToClass({ classId, onAdded }: Props) {
  const [open, setOpen] = useState(false)
  const [students, setStudents] = useState<Student[]>([])
  const [selectedStudent, setSelectedStudent] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function openDialog() {
    setOpen(true)
    setSelectedStudent('')
    setError('')
    setNotice('')
    setLoading(true)
    try {
      const response = await apiRequest<ApiList<Student>>(`/kelas/${classId}/anggota/tersedia`)
      setStudents(response.data)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Daftar siswa gagal dimuat.')
    } finally {
      setLoading(false)
    }
  }

  async function addStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedStudent || saving) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await apiRequest(`/kelas/${classId}/anggota`, {
        method: 'POST',
        body: { user_id: Number(selectedStudent) },
      })
      const added = students.find((student) => student.id === Number(selectedStudent))
      if (added) {
        onAdded?.(added)
        setStudents((current) => current.filter((student) => student.id !== added.id))
      }
      setSelectedStudent('')
      setNotice('Siswa berhasil ditambahkan ke kelas.')
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : 'Siswa gagal ditambahkan.')
    } finally {
      setSaving(false)
    }
  }

  return <>
    <Button onClick={() => void openDialog()} size="small" variant="secondary">
      <UserPlus aria-hidden="true" className="size-4" />Tambah siswa
    </Button>
    <Modal
      description="Pilih akun siswa yang akan bergabung ke kelas ini."
      footer={<><Button disabled={saving} onClick={() => setOpen(false)} variant="secondary">Tutup</Button><Button disabled={!selectedStudent || loading || saving} form={`add-class-student-${classId}`} type="submit">{saving ? 'Menambahkan…' : 'Tambah siswa'}</Button></>}
      isOpen={open}
      onClose={() => { if (!saving) setOpen(false) }}
      size="sm"
      title="Tambah siswa ke kelas"
    >
      {error && <p className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      {notice && <p aria-live="polite" className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{notice}</p>}
      {loading ? (
        <p className="py-6 text-center text-sm text-slate-500">Memuat daftar siswa…</p>
      ) : students.length === 0 ? (
        error ? <Button onClick={() => void openDialog()} size="small" variant="secondary">Coba lagi</Button> : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Semua siswa sudah terdaftar di kelas ini.</p>
      ) : (
        <form className="space-y-4" id={`add-class-student-${classId}`} onSubmit={addStudent}>
          <label className="block text-sm font-medium text-slate-800" htmlFor={`available-class-student-${classId}`}>
            Pilih siswa
            <SelectField
              className="mt-1.5"
              id={`available-class-student-${classId}`}
              onChange={setSelectedStudent}
              options={[{ value: '', label: 'Pilih siswa' }, ...students.map((student) => ({ value: String(student.id), label: `${student.nama} · ${student.email}` }))]}
              required
              value={selectedStudent}
            />
          </label>
          <p className="text-xs text-slate-500">{students.length} siswa tersedia untuk ditambahkan.</p>
        </form>
      )}
    </Modal>
  </>
}
