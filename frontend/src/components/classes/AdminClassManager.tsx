'use client'

import { useState, type FormEvent } from 'react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import Table, { type TableColumn } from '@/components/ui/Table'

// Tipe data tampilan untuk kelas; ini belum mengunci bentuk response backend.
type AdminClassRow = {
  id: number
  name: string
  description: string
  teacherName: string
  code: string
  codeActive: boolean
}

// Tidak ada sumber API kelas yang ditemukan, sehingga daftar sengaja kosong.
const classRows: AdminClassRow[] = []

export default function AdminClassManager() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  // Kolom aksi disiapkan untuk kelas dari API, tetapi tetap nonaktif sampai backend mendukungnya.
  const columns: TableColumn<AdminClassRow>[] = [
    { key: 'name', header: 'Nama kelas', cell: (row) => row.name },
    { key: 'description', header: 'Deskripsi', cell: (row) => row.description || '—' },
    { key: 'teacherName', header: 'Guru pengampu', cell: (row) => row.teacherName },
    { key: 'code', header: 'Kode kelas', cell: (row) => row.code, className: 'whitespace-nowrap' },
    {
      key: 'codeActions',
      header: 'Pengaturan kode',
      cell: (row) => (
        <div className="flex gap-2">
          <Button aria-label={`Ganti kode kelas ${row.name}`} disabled size="small" title="Menunggu API backend" variant="secondary">Ganti</Button>
          <Button aria-label={`${row.codeActive ? 'Nonaktifkan' : 'Aktifkan'} kode kelas ${row.name}`} disabled size="small" title="Menunggu API backend" variant="quiet">
            {row.codeActive ? 'Nonaktifkan' : 'Aktifkan'}
          </Button>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      cell: (row) => (
        <div className="flex gap-2">
          <Button aria-label={`Edit kelas ${row.name}`} disabled size="small" title="Menunggu API backend" variant="secondary">Edit</Button>
          <Button aria-label={`Hapus kelas ${row.name}`} disabled size="small" title="Menunggu API backend" variant="quiet">Hapus</Button>
        </div>
      ),
    },
  ]

  // Form hanya menahan aksi submit agar tidak memberi kesan kelas tersimpan.
  function preventUnavailableSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
  }

  return (
    <>
      <Card
        aria-label="Pengelolaan kelas oleh Admin"
        description="Admin dapat menyiapkan kelas dan memilih Guru setelah API tersedia."
        headerAction={<Button onClick={() => setIsCreateOpen(true)}>Tambah Kelas</Button>}
        title="Semua kelas"
      >
        <Table
          caption="Daftar seluruh kelas"
          columns={columns}
          emptyMessage="Daftar kelas belum tersedia karena sumber data belum tersambung."
          getRowKey={(row) => row.id}
          rows={classRows}
        />
        <p className="mt-4 text-sm leading-5 text-slate-600">
          Kode dibuat oleh backend. Aksi edit, hapus, ganti kode, dan menonaktifkan kode menunggu API.
        </p>
      </Card>

      <Modal
        description="Form ini hanya pratinjau. Kelas belum akan tersimpan sebelum API tersedia."
        footer={(
          <>
            <Button onClick={() => setIsCreateOpen(false)} variant="secondary">Batal</Button>
            <Button disabled form="create-class-form" title="Simpan tersedia setelah API backend terhubung" type="submit">
              Simpan Kelas
            </Button>
          </>
        )}
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Tambah Kelas"
      >
        <form className="space-y-4" id="create-class-form" onSubmit={preventUnavailableSubmit}>
          <Input autoComplete="off" id="class-name" label="Nama kelas" placeholder="Masukkan nama kelas" required />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-800" htmlFor="class-description">
              Deskripsi kelas <span className="font-normal text-slate-500">(opsional)</span>
            </label>
            <textarea
              className="block min-h-24 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              id="class-description"
              placeholder="Tambahkan keterangan kelas jika diperlukan"
              rows={3}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-800" htmlFor="class-teacher">
              Guru pengampu
            </label>
            <select
              className="block min-h-10 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-500"
              disabled
              id="class-teacher"
            >
              <option>Daftar Guru tersedia setelah API tersambung</option>
            </select>
          </div>
          <div className="border-t border-slate-200 pt-3">
            <p className="text-sm font-medium text-slate-800">Kode kelas</p>
            <p className="mt-1 text-sm leading-5 text-slate-600">
              Backend akan membuat kode unik secara otomatis. Admin tidak mengisi kode secara manual.
            </p>
          </div>
          <p className="text-sm text-slate-600">
            Simpan dinonaktifkan agar form ini tidak memberi kesan kelas sudah dibuat.
          </p>
        </form>
      </Modal>
    </>
  )
}
