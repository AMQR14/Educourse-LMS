'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Eye, GraduationCap, Pencil, Trash2, UserRound } from 'lucide-react'
import { ApiError, apiRequest } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import type { ApiItem, Paginated, UserRecord } from '@/lib/lms'
import { formatDate } from '@/lib/lms'
import ProfileAvatar from '@/components/auth/ProfileAvatar'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { useConfirm } from '@/components/ui/ConfirmDialogProvider'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { TableSkeleton } from '@/components/ui/Skeleton'
import SelectField from '@/components/ui/SelectField'
import Table, { type TableColumn } from '@/components/ui/Table'

type ManagedRole = 'guru' | 'siswa'
type UserForm = { nama: string; email: string; password: string; nis: string; nik: string; role: ManagedRole }
type ValidationErrors = Record<string, string[]>
type UserDetails = UserRecord & {
  created_at: string
  last_login_at: string | null
  classes: Array<{ id: number; nama: string; kode: string; guru?: { id: number; nama: string; email: string } | null; tugas_count?: number; siswa_count?: number; ujians_count?: number; uploads_count?: number }>
  submissions?: Array<{ id: number; nilai: string | null; submitted_at: string | null; terlambat: boolean; tugas?: { judul: string; kelas?: { nama: string } | null } | null }>
  exam_attempts?: Array<{ id: number; mulai_at: string; selesai_at: string | null; skor: string; skor_maks: string; status: string; ujian?: { judul: string; kelas?: { nama: string } | null } | null }>
}

const emptyForm: UserForm = { nama: '', email: '', password: '', nis: '', nik: '', role: 'siswa' }
const pageSize = 15

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Permintaan pengguna gagal.'
}

function validationFrom(error: unknown): ValidationErrors {
  return error instanceof ApiError ? error.errors ?? {} : {}
}

export default function AdminUserManager() {
  const confirm = useConfirm()
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<UserRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [searchValue, setSearchValue] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState<Paginated<UserRecord>['meta'] | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [activeUser, setActiveUser] = useState<UserRecord | null>(null)
  const [form, setForm] = useState<UserForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [detailUser, setDetailUser] = useState<UserDetails | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    const query = new URLSearchParams({ per_page: String(pageSize), page: String(page) })
    if (role) query.set('role', role)
    if (searchValue) query.set('search', searchValue)
    try {
      const result = await apiRequest<Paginated<UserRecord>>(`/users?${query.toString()}`)
      setUsers(result.data)
      setMeta(result.meta)
    } catch (loadError) {
      setError(errorMessage(loadError))
      setUsers([])
      setMeta(null)
    } finally {
      setLoading(false)
    }
  }, [page, role, searchValue])

  useEffect(() => { void loadUsers() }, [loadUsers])

  function openCreate() {
    setActiveUser(null)
    setForm(emptyForm)
    setFieldErrors({})
    setFormError(null)
    setIsOpen(true)
  }

  async function openEdit(row: UserRecord) {
    setFormError(null)
    setFieldErrors({})
    try {
      const detail = await apiRequest<ApiItem<UserRecord>>(`/users/${row.id}`)
      const record = detail.data
      if (record.role === 'admin') {
        setError('Akun Admin tidak dapat diedit melalui halaman ini.')
        return
      }
      setActiveUser(record)
      setForm({ nama: record.nama, email: record.email, password: '', nis: record.nis ?? '', nik: record.nik ?? '', role: record.role })
      setIsOpen(true)
    } catch (detailError) {
      setError(errorMessage(detailError))
    }
  }

  async function openDetails(row: UserRecord) {
    setDetailUser(null)
    setDetailError(null)
    setDetailLoading(true)
    try {
      const result = await apiRequest<ApiItem<UserDetails>>(`/users/${row.id}`)
      setDetailUser(result.data)
    } catch (loadError) {
      setDetailError(errorMessage(loadError))
    } finally {
      setDetailLoading(false)
    }
  }

  function updateField<K extends keyof UserForm>(field: K, value: UserForm[K]) {
    setForm((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: [] }))
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const trimmedName = form.nama.trim()
    const trimmedEmail = form.email.trim()
    if (!trimmedName || !trimmedEmail || (!activeUser && form.password.length < 8) || (form.password && form.password.length < 8)) {
      setFormError('Isi nama dan email. Password baru harus berisi minimal 8 karakter.')
      return
    }
    setSaving(true)
    setFormError(null)
    setFieldErrors({})
    const payload: Record<string, string> = { nama: trimmedName, email: trimmedEmail, role: form.role }
    if (form.password) payload.password = form.password
    if (form.role === 'siswa') {
      payload.nis = form.nis.trim()
      if (activeUser?.role === 'guru') payload.nik = ''
    }
    if (form.role === 'guru') {
      payload.nik = form.nik.trim()
      if (activeUser?.role === 'siswa') payload.nis = ''
    }
    try {
      if (activeUser) {
        await apiRequest<ApiItem<UserRecord>>(`/users/${activeUser.id}`, { method: 'PUT', body: payload })
        setNotice('Data pengguna berhasil diperbarui.')
      } else {
        await apiRequest<ApiItem<UserRecord>>('/users', { method: 'POST', body: payload })
        setNotice('Pengguna berhasil ditambahkan.')
      }
      setIsOpen(false)
      await loadUsers()
    } catch (saveError) {
      setFormError(errorMessage(saveError))
      setFieldErrors(validationFrom(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function deleteUser(row: UserRecord) {
    if (row.id === currentUser?.id) {
      setError('Akun yang sedang digunakan tidak dapat dihapus.')
      return
    }
    if (!await confirm({
      title: 'Hapus akun pengguna?',
      message: `Akun ${row.nama} (${row.email}) akan dihapus.`,
      confirmLabel: 'Hapus akun',
      tone: 'danger',
    })) return
    setDeletingId(row.id)
    setError(null)
    setNotice(null)
    try {
      const result = await apiRequest<{ message: string }>(`/users/${row.id}`, { method: 'DELETE' })
      setNotice(result.message)
      await loadUsers()
    } catch (deleteError) {
      setError(errorMessage(deleteError))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <Card aria-label="Pengelolaan pengguna" description="Data dan perubahan dimuat langsung dari API Laravel." headerAction={<Button onClick={openCreate}>Tambah Pengguna</Button>} title="Daftar Pengguna">
        {error && <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><p role="alert">{error}</p><Button onClick={() => void loadUsers()} size="small" variant="secondary">Coba lagi</Button></div>}
        {notice && <p aria-live="polite" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        <form className="mb-4 grid gap-3 sm:grid-cols-[1fr_12rem_auto]" onSubmit={(event) => { event.preventDefault(); setPage(1); setSearchValue(search.trim()) }}>
          <Input id="user-search" label="Cari pengguna" onChange={(event) => setSearch(event.target.value)} placeholder="Nama atau email" value={search} />
          <div><label className="mb-1.5 block text-sm font-medium text-slate-800" htmlFor="user-role-filter">Filter role</label><SelectField id="user-role-filter" onChange={(value) => { setRole(value); setPage(1) }} options={[{ value: '', label: 'Semua role' }, { value: 'siswa', label: 'Siswa' }, { value: 'guru', label: 'Guru' }, { value: 'admin', label: 'Admin' }]} value={role} /></div>
          <div className="flex items-end"><Button type="submit" variant="secondary">Cari</Button></div>
        </form>
        {loading ? <TableSkeleton columns={5} label="Memuat pengguna" rows={5} /> : !error && users.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center">
            <UserRound aria-hidden="true" className="mx-auto size-8 text-slate-400" />
            <p className="mt-3 font-medium text-slate-700">Tidak ada pengguna yang cocok</p>
            <p className="mt-1 text-sm text-slate-500">Ubah kata kunci atau filter role untuk melihat hasil lain.</p>
          </div>
        ) : !error && (
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <Table
              caption="Daftar pengguna"
              columns={[
                {
                  key: 'nama',
                  header: 'Nama',
                  cell: (row) => (
                    <div className="flex items-center gap-2.5">
                      {row.profile_picture ? (
                        <ProfileAvatar name={row.nama} profilePicture={row.profile_picture} size="sm" userId={row.id} />
                      ) : (
                        <span className={`grid size-8 shrink-0 place-items-center rounded-full ${row.role === 'guru' ? 'bg-violet-50 text-violet-800' : row.role === 'admin' ? 'bg-amber-50 text-amber-800' : 'bg-teal-50 text-teal-800'}`}>
                          {row.role === 'guru' ? <GraduationCap aria-hidden="true" className="size-4" /> : <UserRound aria-hidden="true" className="size-4" />}
                        </span>
                      )}
                      <span className="font-semibold text-slate-900">{row.nama}</span>
                    </div>
                  ),
                },
                {
                  key: 'email',
                  header: 'Email',
                  cell: (row) => <span className="break-all text-slate-600">{row.email}</span>,
                },
                {
                  key: 'role',
                  header: 'Role',
                  cell: (row) => (
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${row.role === 'guru' ? 'bg-violet-50 text-violet-800' : row.role === 'admin' ? 'bg-amber-50 text-amber-800' : 'bg-teal-50 text-teal-800'}`}>
                      {row.role}
                    </span>
                  ),
                },
                {
                  key: 'identifier',
                  header: 'NIS / NIK',
                  cell: (row) => (
                    <span className="text-slate-700">
                      {row.role === 'siswa' ? row.nis || '—' : row.role === 'guru' ? row.nik || '—' : 'Administrator'}
                    </span>
                  ),
                },
                {
                  key: 'actions',
                  header: 'Aksi',
                  className: 'w-1 whitespace-nowrap',
                  cell: (row) => (
                    <div className="flex items-center gap-1.5">
                      <Button onClick={() => void openDetails(row)} size="small" variant="secondary">
                        <Eye aria-hidden="true" className="size-3.5" />
                        Detail
                      </Button>
                      {row.role !== 'admin' && (
                        <>
                          <Button disabled={deletingId !== null} onClick={() => void openEdit(row)} size="small" variant="secondary">
                            <Pencil aria-hidden="true" className="size-3.5" />
                            Edit
                          </Button>
                          <Button className="hover:bg-red-50 hover:text-red-700" disabled={deletingId !== null} onClick={() => void deleteUser(row)} size="small" variant="quiet">
                            <Trash2 aria-hidden="true" className="size-3.5" />
                            {deletingId === row.id ? 'Menghapus…' : 'Hapus'}
                          </Button>
                        </>
                      )}
                    </div>
                  ),
                },
              ] satisfies TableColumn<UserRecord>[]}
              getRowKey={(row) => row.id}
              rows={users}
            />
          </div>
        )}
        {meta && !loading && meta.last_page > 1 && <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-600"><span>Halaman {meta.current_page} dari {meta.last_page} · {meta.total} pengguna</span><div className="flex gap-2"><Button disabled={page <= 1} onClick={() => setPage((current) => current - 1)} size="small" variant="secondary">Sebelumnya</Button><Button disabled={page >= meta.last_page} onClick={() => setPage((current) => current + 1)} size="small" variant="secondary">Berikutnya</Button></div></div>}
      </Card>

      <Modal description={activeUser ? 'Perbarui informasi akun. Kosongkan password jika tidak ingin menggantinya.' : 'Buat akun Guru atau Siswa baru.'} footer={<><Button disabled={saving} onClick={() => setIsOpen(false)} variant="secondary">Batal</Button><Button disabled={saving} form="user-form" type="submit">{saving ? 'Menyimpan…' : activeUser ? 'Simpan perubahan' : 'Tambah pengguna'}</Button></>} isOpen={isOpen} onClose={() => { if (!saving) setIsOpen(false) }} title={activeUser ? 'Edit pengguna' : 'Tambah pengguna'}>
        <form className="space-y-4" id="user-form" onSubmit={submitForm}>
          <Input autoComplete="name" error={fieldErrors.nama?.join(' ')} id="user-name" label="Nama" onChange={(event) => updateField('nama', event.target.value)} required value={form.nama} />
          <Input autoComplete="email" error={fieldErrors.email?.join(' ')} id="user-email" label="Email" onChange={(event) => updateField('email', event.target.value)} required type="email" value={form.email} />
          <Input autoComplete={activeUser ? 'new-password' : 'new-password'} error={fieldErrors.password?.join(' ')} id="user-password" label={activeUser ? 'Password baru (opsional)' : 'Password'} minLength={activeUser ? undefined : 8} onChange={(event) => updateField('password', event.target.value)} required={!activeUser} type="password" value={form.password} />
          <div><label className="mb-1.5 block text-sm font-medium text-slate-800" htmlFor="user-role">Role</label><SelectField id="user-role" onChange={(value) => updateField('role', value as ManagedRole)} options={[{ value: 'siswa', label: 'Siswa' }, { value: 'guru', label: 'Guru' }]} value={form.role} /></div>
          {form.role === 'siswa' ? <Input autoComplete="off" error={fieldErrors.nis?.join(' ')} id="user-nis" label="NIS (opsional)" onChange={(event) => updateField('nis', event.target.value)} value={form.nis} /> : <Input autoComplete="off" error={fieldErrors.nik?.join(' ')} id="user-nik" label="NIK (opsional)" onChange={(event) => updateField('nik', event.target.value)} value={form.nik} />}
          {formError && <p className="text-sm text-red-700" role="alert">{formError}</p>}
        </form>
      </Modal>
      <Modal description="Informasi akun, kelas, dan aktivitas pembelajaran pengguna." footer={<Button onClick={() => { setDetailUser(null); setDetailError(null) }} variant="secondary">Tutup</Button>} isOpen={detailLoading || detailUser !== null || detailError !== null} onClose={() => { if (!detailLoading) { setDetailUser(null); setDetailError(null) } }} title={detailUser ? `Detail pengguna · ${detailUser.nama}` : 'Detail pengguna'}>
        {detailLoading ? <p className="py-8 text-center text-sm text-slate-500">Memuat detail pengguna…</p> : detailError ? <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{detailError}</p> : detailUser && <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          {detailUser.role !== 'admin' && (
            <div className="flex items-center gap-3">
              <ProfileAvatar name={detailUser.nama} profilePicture={detailUser.profile_picture} size="md" userId={detailUser.id} />
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{detailUser.nama}</p>
                <p className="truncate text-xs text-slate-500">{detailUser.email}</p>
              </div>
            </div>
          )}
          <section className="grid gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <p><span className="block text-xs text-slate-500">Email</span><strong className="break-all text-slate-900">{detailUser.email}</strong></p>
            <p><span className="block text-xs text-slate-500">Peran</span><strong className="capitalize text-slate-900">{detailUser.role}</strong></p>
            <p><span className="block text-xs text-slate-500">NIS / NIK</span><strong className="text-slate-900">{detailUser.nis || detailUser.nik || 'Belum diisi'}</strong></p>
            <p><span className="block text-xs text-slate-500">Akun dibuat</span><strong className="text-slate-900">{formatDate(detailUser.created_at)}</strong></p>
            <p className="sm:col-span-2"><span className="block text-xs text-slate-500">Login terakhir</span><strong className="text-slate-900">{detailUser.last_login_at ? formatDate(detailUser.last_login_at) : 'Belum ada riwayat login'}</strong></p>
          </section>
          <section>
            <h3 className="mb-2 font-semibold text-slate-900">{detailUser.role === 'guru' ? 'Kelas yang diajar' : 'Kelas yang diikuti'} <span className="font-normal text-slate-500">({detailUser.classes.length})</span></h3>
            {detailUser.classes.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Tidak ada kelas.</p> : <ul className="space-y-2">{detailUser.classes.map((kelas) => <li className="rounded-lg border border-slate-200 p-3" key={kelas.id}><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold text-slate-900">{kelas.nama}</p><span className="font-mono text-xs text-slate-500">{kelas.kode}</span></div>{detailUser.role === 'siswa' ? <p className="mt-1 text-sm text-slate-600">Guru: {kelas.guru?.nama ?? 'Belum ditugaskan'} · {kelas.tugas_count ?? 0} tugas</p> : <p className="mt-1 text-sm text-slate-600">{kelas.siswa_count ?? 0} siswa · {kelas.tugas_count ?? 0} tugas · {kelas.ujians_count ?? 0} ujian · {kelas.uploads_count ?? 0} materi</p>}</li>)}</ul>}
          </section>
          {detailUser.role === 'siswa' && <>
            <section><h3 className="mb-2 font-semibold text-slate-900">Pengumpulan tugas <span className="font-normal text-slate-500">({detailUser.submissions?.length ?? 0})</span></h3>{!detailUser.submissions?.length ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Belum ada pengumpulan tugas.</p> : <ul className="divide-y divide-slate-100">{detailUser.submissions.map((submission) => <li className="py-2 text-sm" key={submission.id}><p className="font-medium text-slate-900">{submission.tugas?.judul ?? 'Tugas'} <span className="font-normal text-slate-500">· {submission.tugas?.kelas?.nama ?? 'Kelas'}</span></p><p className="text-slate-600">Nilai: {submission.nilai ?? 'Belum dinilai'} · {submission.terlambat ? 'Terlambat' : 'Tepat waktu'} · {formatDate(submission.submitted_at)}</p></li>)}</ul>}</section>
            <section><h3 className="mb-2 font-semibold text-slate-900">Percobaan ujian <span className="font-normal text-slate-500">({detailUser.exam_attempts?.length ?? 0})</span></h3>{!detailUser.exam_attempts?.length ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Belum ada percobaan ujian.</p> : <ul className="divide-y divide-slate-100">{detailUser.exam_attempts.map((attempt) => <li className="py-2 text-sm" key={attempt.id}><p className="font-medium text-slate-900">{attempt.ujian?.judul ?? 'Ujian'} <span className="font-normal text-slate-500">· {attempt.ujian?.kelas?.nama ?? 'Kelas'}</span></p><p className="capitalize text-slate-600">Nilai {attempt.skor}/{attempt.skor_maks} · {attempt.status.replaceAll('_', ' ')} · {formatDate(attempt.mulai_at)}</p></li>)}</ul>}</section>
          </>}
        </div>}
      </Modal>
    </>
  )
}
