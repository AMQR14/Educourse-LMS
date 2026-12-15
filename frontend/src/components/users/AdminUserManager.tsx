'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { GraduationCap, Pencil, Trash2, UserRound } from 'lucide-react'
import { ApiError, apiRequest } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import type { ApiItem, Paginated, UserRecord } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { useConfirm } from '@/components/ui/ConfirmDialogProvider'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { CardGridSkeleton } from '@/components/ui/Skeleton'

type ManagedRole = 'guru' | 'siswa'
type UserForm = { nama: string; email: string; password: string; nis: string; nik: string; role: ManagedRole }
type ValidationErrors = Record<string, string[]>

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
          <div><label className="mb-1.5 block text-sm font-medium text-slate-800" htmlFor="user-role-filter">Filter role</label><select className="block min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" id="user-role-filter" onChange={(event) => { setRole(event.target.value); setPage(1) }} value={role}><option value="">Semua role</option><option value="siswa">Siswa</option><option value="guru">Guru</option><option value="admin">Admin</option></select></div>
          <div className="flex items-end"><Button type="submit" variant="secondary">Cari</Button></div>
        </form>
        {loading ? <CardGridSkeleton count={3} label="Memuat pengguna" cardClassName="flex min-h-56 flex-col rounded-lg border border-slate-200 bg-white p-4 shadow-sm" /> : !error && users.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center">
            <UserRound aria-hidden="true" className="mx-auto size-8 text-slate-400" />
            <p className="mt-3 font-medium text-slate-700">Tidak ada pengguna yang cocok</p>
            <p className="mt-1 text-sm text-slate-500">Ubah kata kunci atau filter role untuk melihat hasil lain.</p>
          </div>
        ) : !error && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {users.map((row) => (
              <article className="flex min-h-56 flex-col rounded-lg border border-slate-200 p-4" key={row.id}>
                <div className="flex items-start gap-3">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-full ${row.role === 'guru' ? 'bg-violet-50 text-violet-800' : row.role === 'admin' ? 'bg-amber-50 text-amber-800' : 'bg-teal-50 text-teal-800'}`}>
                    {row.role === 'guru' ? <GraduationCap aria-hidden="true" className="size-5" /> : <UserRound aria-hidden="true" className="size-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-bold text-slate-900">{row.nama}</h3>
                    <p className="mt-1 break-all text-sm text-slate-600">{row.email}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${row.role === 'guru' ? 'bg-violet-50 text-violet-800' : row.role === 'admin' ? 'bg-amber-50 text-amber-800' : 'bg-teal-50 text-teal-800'}`}>{row.role}</span>
                </div>
                <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{row.role === 'siswa' ? 'NIS' : row.role === 'guru' ? 'NIK' : 'Akun'}</p>
                  <p className="mt-1 font-semibold text-slate-800">{row.role === 'siswa' ? row.nis || 'Belum diisi' : row.role === 'guru' ? row.nik || 'Belum diisi' : 'Administrator'}</p>
                </div>
                <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {row.role === 'admin' ? <p className="text-xs text-slate-500">Akun admin tidak dikelola di halaman ini.</p> : <>
                    <Button disabled={deletingId !== null} onClick={() => void openEdit(row)} size="small" variant="secondary"><Pencil aria-hidden="true" className="size-4" />Edit</Button>
                    <Button disabled={deletingId !== null} onClick={() => void deleteUser(row)} size="small" variant="danger"><Trash2 aria-hidden="true" className="size-4" />{deletingId === row.id ? 'Menghapus…' : 'Hapus'}</Button>
                  </>}
                </div>
              </article>
            ))}
          </div>
        )}
        {meta && !loading && meta.last_page > 1 && <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-600"><span>Halaman {meta.current_page} dari {meta.last_page} · {meta.total} pengguna</span><div className="flex gap-2"><Button disabled={page <= 1} onClick={() => setPage((current) => current - 1)} size="small" variant="secondary">Sebelumnya</Button><Button disabled={page >= meta.last_page} onClick={() => setPage((current) => current + 1)} size="small" variant="secondary">Berikutnya</Button></div></div>}
      </Card>

      <Modal description={activeUser ? 'Perbarui informasi akun. Kosongkan password jika tidak ingin menggantinya.' : 'Buat akun Guru atau Siswa baru.'} footer={<><Button disabled={saving} onClick={() => setIsOpen(false)} variant="secondary">Batal</Button><Button disabled={saving} form="user-form" type="submit">{saving ? 'Menyimpan…' : activeUser ? 'Simpan perubahan' : 'Tambah pengguna'}</Button></>} isOpen={isOpen} onClose={() => { if (!saving) setIsOpen(false) }} title={activeUser ? 'Edit pengguna' : 'Tambah pengguna'}>
        <form className="space-y-4" id="user-form" onSubmit={submitForm}>
          <Input autoComplete="name" error={fieldErrors.nama?.join(' ')} id="user-name" label="Nama" onChange={(event) => updateField('nama', event.target.value)} required value={form.nama} />
          <Input autoComplete="email" error={fieldErrors.email?.join(' ')} id="user-email" label="Email" onChange={(event) => updateField('email', event.target.value)} required type="email" value={form.email} />
          <Input autoComplete={activeUser ? 'new-password' : 'new-password'} error={fieldErrors.password?.join(' ')} id="user-password" label={activeUser ? 'Password baru (opsional)' : 'Password'} minLength={activeUser ? undefined : 8} onChange={(event) => updateField('password', event.target.value)} required={!activeUser} type="password" value={form.password} />
          <div><label className="mb-1.5 block text-sm font-medium text-slate-800" htmlFor="user-role">Role</label><select className="block min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" id="user-role" onChange={(event) => updateField('role', event.target.value as ManagedRole)} value={form.role}><option value="siswa">Siswa</option><option value="guru">Guru</option></select></div>
          {form.role === 'siswa' ? <Input autoComplete="off" error={fieldErrors.nis?.join(' ')} id="user-nis" label="NIS (opsional)" onChange={(event) => updateField('nis', event.target.value)} value={form.nis} /> : <Input autoComplete="off" error={fieldErrors.nik?.join(' ')} id="user-nik" label="NIK (opsional)" onChange={(event) => updateField('nik', event.target.value)} value={form.nik} />}
          {formError && <p className="text-sm text-red-700" role="alert">{formError}</p>}
        </form>
      </Modal>
    </>
  )
}
