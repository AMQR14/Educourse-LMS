'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Search, UserRound } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import { apiRequest } from '@/lib/api'
import { formatDate } from '@/lib/lms'
import { TableSkeleton } from '@/components/ui/Skeleton'
import SelectField from '@/components/ui/SelectField'
import Table, { type TableColumn } from '@/components/ui/Table'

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
          <SelectField id="login-log-role" onChange={(value) => { setRole(value); setPage(1) }} options={[{ value: '', label: 'Semua role' }, { value: 'admin', label: 'Admin' }, { value: 'guru', label: 'Guru' }, { value: 'siswa', label: 'Siswa' }]} value={role} />
        </div>
        <div className="flex items-end"><Button type="submit"><Search aria-hidden="true" className="size-4" />Cari</Button></div>
      </form>

      {error && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><p role="alert">{error}</p><Button onClick={() => void load()} size="small" variant="secondary">Coba lagi</Button></div>}
      {loading ? <TableSkeleton columns={4} label="Memuat riwayat login" rows={5} /> : logs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center">
          <UserRound aria-hidden="true" className="mx-auto size-8 text-slate-400" />
          <p className="mt-3 font-medium text-slate-700">{error ? 'Riwayat belum dapat ditampilkan' : 'Belum ada riwayat login'}</p>
          {!error && <p className="mt-1 text-sm text-slate-500">Login berhasil berikutnya akan muncul di sini.</p>}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <Table
            caption="Riwayat login pengguna"
            columns={[
              {
                key: 'nama',
                header: 'Pengguna',
                cell: (log) => (
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-800">
                      <UserRound aria-hidden="true" className="size-4" />
                    </span>
                    <span className="font-semibold text-slate-900">{log.nama}</span>
                  </div>
                ),
              },
              {
                key: 'email',
                header: 'Email',
                cell: (log) => <span className="break-all text-slate-600">{log.email}</span>,
              },
              {
                key: 'role',
                header: 'Role',
                cell: (log) => (
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${roleClass(log.role)}`}>
                    {log.role}
                  </span>
                ),
              },
              {
                key: 'logged_in_at',
                header: 'Waktu login',
                cell: (log) => <span className="whitespace-nowrap text-slate-600">{formatDate(log.logged_in_at)}</span>,
              },
            ] satisfies TableColumn<LoginLog>[]}
            getRowKey={(log) => log.id}
            rows={logs}
          />
        </div>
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
