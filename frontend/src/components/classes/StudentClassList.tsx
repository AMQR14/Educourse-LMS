'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { GraduationCap, LogOut } from 'lucide-react'
import { apiRequest } from '@/lib/api'
import type { ApiList, Kelas } from '@/lib/lms'
import ProfileAvatar from '@/components/auth/ProfileAvatar'
import Button from '@/components/ui/Button'
import { useConfirm } from '@/components/ui/ConfirmDialogProvider'
import Input from '@/components/ui/Input'
import SelectField from '@/components/ui/SelectField'
import { CardGridSkeleton } from '@/components/ui/Skeleton'

type StudentClassRow = Kelas & { guruName: string }

export default function StudentClassList() {
  const confirm = useConfirm()
  const [classes, setClasses] = useState<StudentClassRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [leavingId, setLeavingId] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('name_asc')

  const loadClasses = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiRequest<ApiList<Kelas>>('/kelas')
      setClasses(response.data.map((kelas) => ({
        ...kelas,
        guruName: kelas.guru?.nama ?? 'Guru belum ditugaskan',
      })))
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

  const visibleClasses = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    const filtered = keyword
      ? classes.filter((kelas) =>
        `${kelas.nama} ${kelas.guruName} ${kelas.kode} ${kelas.deskripsi ?? ''}`
          .toLowerCase()
          .includes(keyword),
      )
      : [...classes]

    return filtered.sort((left, right) => {
      if (sort === 'name_desc') return right.nama.localeCompare(left.nama, 'id-ID')
      if (sort === 'teacher_asc') {
        return left.guruName.localeCompare(right.guruName, 'id-ID') || left.nama.localeCompare(right.nama, 'id-ID')
      }
      if (sort === 'newest') {
        return (right.created_at ?? '').localeCompare(left.created_at ?? '') || right.id - left.id
      }
      return left.nama.localeCompare(right.nama, 'id-ID')
    })
  }, [classes, search, sort])

  return (
    <>
      {notice && <p aria-live="polite" className="mb-3 text-sm text-emerald-700">{notice}</p>}
      {error && <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><span>{error}</span><Button onClick={() => void loadClasses()} size="small" variant="secondary">Coba lagi</Button></div>}
      {!loading && classes.length > 0 && (
        <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_13rem] sm:items-end">
          <Input
            id="student-class-search"
            label="Cari kelas"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nama kelas, guru, atau kode"
            value={search}
          />
          <label className="block text-sm font-medium text-slate-800" htmlFor="student-class-sort">
            Urutkan
            <div className="mt-1.5 font-normal">
              <SelectField
                id="student-class-sort"
                onChange={setSort}
                options={[
                  { value: 'name_asc', label: 'Nama kelas: A–Z' },
                  { value: 'name_desc', label: 'Nama kelas: Z–A' },
                  { value: 'teacher_asc', label: 'Nama guru: A–Z' },
                  { value: 'newest', label: 'Terbaru' },
                ]}
                value={sort}
              />
            </div>
          </label>
        </div>
      )}
      {loading ? (
        <CardGridSkeleton
          compact
          count={3}
          label="Memuat kelas"
          cardClassName="min-h-44 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        />
      ) : classes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center">
          <GraduationCap aria-hidden="true" className="mx-auto size-8 text-slate-400" />
          <p className="mt-3 font-medium text-slate-700">Kamu belum bergabung ke kelas</p>
          <p className="mt-1 text-sm text-slate-500">Gunakan kode kelas dari Gurumu untuk mulai belajar.</p>
        </div>
      ) : visibleClasses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center">
          <GraduationCap aria-hidden="true" className="mx-auto size-8 text-slate-400" />
          <p className="mt-3 font-medium text-slate-700">Tidak ada kelas yang cocok</p>
          <p className="mt-1 text-sm text-slate-500">Ubah kata kunci pencarian untuk menemukan kelas lainnya.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleClasses.map((kelas) => (
            <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md" key={kelas.id}>
              <div className="flex items-start justify-between gap-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700">
                  <GraduationCap aria-hidden="true" className="size-4" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">Aktif</span>
              </div>
              <h3 className="mt-3 truncate text-base font-bold text-slate-900">{kelas.nama}</h3>
              <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-slate-600">{kelas.deskripsi || 'Belum ada deskripsi kelas.'}</p>
              <div className="mb-3 mt-3 flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                <span className="flex min-w-0 items-center gap-1.5 font-medium text-slate-700">
                  <ProfileAvatar name={kelas.guruName} profilePicture={kelas.guru?.profile_picture} size="xs" userId={kelas.guru?.id} />
                  <span className="truncate">{kelas.guruName}</span>
                </span>
                <span className="shrink-0 font-mono font-semibold tracking-wider text-slate-500">{kelas.kode}</span>
              </div>
              <div className="mt-auto grid grid-cols-[1fr_auto] items-center gap-2 border-t border-slate-100 pt-3">
                <Link
                  aria-label={`Buka kelas ${kelas.nama}`}
                  className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-base font-medium text-slate-800 transition hover:bg-slate-50"
                  href={`/siswa/kelas/${kelas.id}`}
                >
                  Buka kelas
                </Link>
                <Button disabled={leavingId === kelas.id} onClick={() => void leaveClass(kelas)} size="small" variant="quiet">
                  <LogOut aria-hidden="true" className="size-3.5" />
                  {leavingId === kelas.id ? 'Memproses…' : 'Keluar'}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
