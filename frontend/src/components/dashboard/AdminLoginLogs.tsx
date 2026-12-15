'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Search, UserRound } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import { apiRequest } from '@/lib/api'
import { formatDate } from '@/lib/lms'
import { CardGridSkeleton } from '@/components/ui/Skeleton'

type LoginLog = { id: number; user_id: number | null; nama: string; email: string; role: string; logged_in_at: string }
type LoginLogsPage = {
  data: LoginLog[]
  meta: { current_page: number; last_page: number; per_page: number; total: number }
}

function roleClass(role: string): string {
  if (role === 'admin') return 'bg-amber-50 text-amber-800'
  if (role === 'guru') return 'bg-violet-50 text-violet-800'
  return 'bg-teal-50 text-teal-800'
}

export default function AdminLoginLogs() {
  const [logs, setLogs] = useState<LoginLog[]>([])
  const [meta, setMeta] = useState<LoginLogsPage['meta'] | null>(null)
  const [search, setSearch] = useState('')
  const [searchValue, setSearchValue] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const query = new URLSearchParams({ page: String(page), per_page: '20' })
    if (searchValue) query.set('search', searchValue)
    if (role) query.set('role', role)
    try {
      const result = await apiRequest<LoginLogsPage>(`/admin/login-logs?${query.toString()}`)
      setLogs(result.data)
      setMeta(result.meta)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Riwayat login gagal dimuat.')
      setLogs([])
      setMeta(null)
    } finally {
      setLoading(false)
    }
  }, [page, role, searchValue])

  useEffect(() => { void load() }, [load])

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPage(1)
    setSearchValue(search.trim())
  }

  return (
    <Card description="Hanya login berhasil yang dicatat. Riwayat dimulai sejak fitur pencatatan diaktifkan." title="Riwayat login pengguna">
      <form className="mb-5 grid gap-3 sm:grid-cols-[1fr_12rem_auto]" onSubmit={applyFilters}>
        <Input id="login-log-search" label="Cari nama atau email" onChange={(event) => setSearch(event.target.value)} placeholder="Nama atau email" value={search} />
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-800" htmlFor="login-log-role">Role</label>
          <select className="block min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" id="login-log-role" onChange={(event) => { setRole(event.target.value); setPage(1) }} value={role}>
            <option value="">Semua role</option><option value="admin">Admin</option><option value="guru">Guru</option><option value="siswa">Siswa</option>
          </select>
        </div>
        <div className="flex items-end"><Button type="submit"><Search aria-hidden="true" className="size-4" />Cari</Button></div>
      </form>

      {error && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><p role="alert">{error}</p><Button onClick={() => void load()} size="small" variant="secondary">Coba lagi</Button></div>}
      {loading ? <CardGridSkeleton compact count={4} label="Memuat riwayat login" cardClassName="rounded-lg border border-slate-200 bg-white p-4 shadow-sm" className="grid gap-3 sm:grid-cols-2" /> : logs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center">
          <UserRound aria-hidden="true" className="mx-auto size-8 text-slate-400" />
          <p className="mt-3 font-medium text-slate-700">{error ? 'Riwayat belum dapat ditampilkan' : 'Belum ada riwayat login'}</p>
          {!error && <p className="mt-1 text-sm text-slate-500">Login berhasil berikutnya akan muncul di sini.</p>}
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {logs.map((log) => (
            <li className="flex items-start gap-3 rounded-lg border border-slate-200 p-4" key={log.id}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-800"><UserRound aria-hidden="true" className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="truncate font-semibold text-slate-900">{log.nama}</p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${roleClass(log.role)}`}>{log.role}</span>
                </div>
                <p className="mt-1 break-all text-sm text-slate-600">{log.email}</p>
                <p className="mt-3 text-xs text-slate-500">Login berhasil · {formatDate(log.logged_in_at)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {meta && !loading && meta.last_page > 1 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
          <span>Halaman {meta.current_page} dari {meta.last_page} · {meta.total} login</span>
          <div className="flex gap-2">
            <Button disabled={page <= 1} onClick={() => setPage((current) => current - 1)} size="small" variant="secondary">Sebelumnya</Button>
            <Button disabled={page >= meta.last_page} onClick={() => setPage((current) => current + 1)} size="small" variant="secondary">Berikutnya</Button>
          </div>
        </div>
      )}
    </Card>
  )
}
