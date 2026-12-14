'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, GraduationCap, LogOut, UserRound } from 'lucide-react'
import { apiRequest } from '@/lib/api'
import type { ApiItem, ApiList, Kelas } from '@/lib/lms'
import Button from '@/components/ui/Button'
import { useConfirm } from '@/components/ui/ConfirmDialogProvider'

type StudentClassRow = Kelas & { guruName: string }

export default function StudentClassList() {
  const confirm = useConfirm()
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
    if (!await confirm({
      title: 'Keluar dari kelas?',
      message: `Kamu akan keluar dari kelas “${kelas.nama}”.`,
      confirmLabel: 'Keluar dari kelas',
      tone: 'danger',
    })) return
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

  return (
    <>
      {notice && <p aria-live="polite" className="mb-3 text-sm text-emerald-700">{notice}</p>}
      {error && <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><span>{error}</span><Button onClick={() => void loadClasses()} size="small" variant="secondary">Coba lagi</Button></div>}
      {loading ? <p className="py-8 text-center text-sm text-slate-500">Memuat kelas…</p> : classes.length === 0 ? <div className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center"><GraduationCap aria-hidden="true" className="mx-auto size-8 text-slate-400" /><p className="mt-3 font-medium text-slate-700">Kamu belum bergabung ke kelas</p><p className="mt-1 text-sm text-slate-500">Gunakan kode kelas dari Gurumu untuk mulai belajar.</p></div> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {classes.map((kelas) => (
            <article className="rounded-lg border border-slate-200 transition hover:border-teal-300 hover:shadow-sm" key={kelas.id}>
              <Link aria-label={`Buka kelas ${kelas.nama}`} className="block rounded-t-lg p-5 focus-visible:outline-offset-[-3px]" href={`/siswa/kelas/${kelas.id}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="grid size-10 place-items-center rounded-lg bg-teal-50 text-teal-700"><GraduationCap aria-hidden="true" className="size-5" /></div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">Aktif</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{kelas.nama}</h3>
                <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><UserRound aria-hidden="true" className="size-4" />{kelas.guruName}</p>
                <p className="mt-4 min-h-12 text-sm leading-6 text-slate-600">{kelas.deskripsi || 'Belum ada deskripsi kelas.'}</p>
                <span className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-teal-800">Buka kelas<ArrowRight aria-hidden="true" className="size-4" /></span>
              </Link>
              <div className="flex items-center justify-between border-t border-slate-100 px-5 pb-5 pt-4">
                <span className="font-mono text-xs font-semibold text-slate-500">{kelas.kode}</span>
                <Button disabled={leavingId === kelas.id} onClick={() => void leaveClass(kelas)} size="small" variant="quiet"><LogOut aria-hidden="true" className="size-4" />{leavingId === kelas.id ? 'Memproses…' : 'Keluar'}</Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
