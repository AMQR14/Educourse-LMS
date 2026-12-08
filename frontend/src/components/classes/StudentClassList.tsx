'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '@/lib/api'
import type { ApiItem, ApiList, Kelas } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Table, { type TableColumn } from '@/components/ui/Table'

type StudentClassRow = Kelas & { guruName: string }

export default function StudentClassList() {
  const [classes, setClasses] = useState<StudentClassRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [leavingId, setLeavingId] = useState<number | null>(null)
  const [notice, setNotice] = useState('')

  const loadClasses = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiRequest<ApiList<Kelas>>('/kelas')
      const detailed = await Promise.all(response.data.map(async (kelas) => {
        try {
          const detail = await apiRequest<ApiItem<Kelas>>(`/kelas/${kelas.id}`)
          return { ...detail.data, guruName: detail.data.guru?.nama ?? 'Guru belum ditugaskan' }
        } catch {
          return { ...kelas, guruName: 'Informasi Guru tidak tersedia' }
        }
      }))
      setClasses(detailed)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Kelas tidak dapat dimuat.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadClasses()
    const refresh = () => void loadClasses()
    window.addEventListener('mylms:classes-changed', refresh)
    return () => window.removeEventListener('mylms:classes-changed', refresh)
  }, [loadClasses])

  async function leaveClass(kelas: StudentClassRow) {
    if (!window.confirm(`Keluar dari kelas “${kelas.nama}”?`)) return
    setLeavingId(kelas.id)
    setError(null)
    setNotice('')
    try {
      const response = await apiRequest<{ message: string }>(`/kelas/${kelas.id}/leave`, { method: 'DELETE' })
      setNotice(response.message)
      await loadClasses()
    } catch (leaveError) {
      setError(leaveError instanceof Error ? leaveError.message : 'Belum berhasil keluar dari kelas.')
    } finally {
      setLeavingId(null)
    }
  }

  const columns: TableColumn<StudentClassRow>[] = [
    { key: 'nama', header: 'Nama kelas', cell: (row) => row.nama },
    { key: 'guru', header: 'Guru', cell: (row) => row.guruName },
    { key: 'deskripsi', header: 'Deskripsi', cell: (row) => row.deskripsi || '—' },
    { key: 'leave', header: 'Aksi', cell: (row) => <Button disabled={leavingId === row.id} onClick={() => void leaveClass(row)} size="small" variant="quiet">{leavingId === row.id ? 'Memproses…' : 'Keluar'}</Button> },
  ]

  return (
    <>
      {notice && <p aria-live="polite" className="mb-3 text-sm text-emerald-700">{notice}</p>}
      {error && <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><span>{error}</span><Button onClick={() => void loadClasses()} size="small" variant="secondary">Coba lagi</Button></div>}
      {loading ? <p className="py-8 text-center text-sm text-slate-500">Memuat kelas…</p> : <Table caption="Kelas yang diikuti Siswa" columns={columns} emptyMessage="Kamu belum bergabung ke kelas." getRowKey={(row) => row.id} rows={classes} />}
    </>
  )
}
