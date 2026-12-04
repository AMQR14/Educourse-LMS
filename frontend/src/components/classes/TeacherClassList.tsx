'use client'

import { useState } from 'react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Table, { type TableColumn } from '@/components/ui/Table'

// Tipe ini hanya untuk presentasi kelas yang ditugaskan kepada Guru.
type TeacherClassRow = {
  id: number
  name: string
  description: string
  code: string
}

// Isi daftar akan berasal dari kelas Guru yang dikirim API; tidak ada data contoh.
const classRows: TeacherClassRow[] = []

export default function TeacherClassList() {
  const [copyMessage, setCopyMessage] = useState('')

  // Salin hanya kode dari baris yang benar-benar diterima; belum ada kode saat daftar kosong.
  async function copyClassCode(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopyMessage('Kode kelas disalin.')
    } catch {
      setCopyMessage('Browser tidak mengizinkan penyalinan kode.')
    }
  }

  const columns: TableColumn<TeacherClassRow>[] = [
    { key: 'name', header: 'Nama kelas', cell: (row) => row.name },
    { key: 'description', header: 'Deskripsi', cell: (row) => row.description || '—' },
    { key: 'code', header: 'Kode kelas', cell: (row) => row.code, className: 'whitespace-nowrap' },
    {
      key: 'copy',
      header: 'Aksi',
      cell: (row) => (
        <Button disabled={!row.code} onClick={() => void copyClassCode(row.code)} size="small" variant="secondary">
          Salin Kode
        </Button>
      ),
    },
  ]

  return (
    <Card
      aria-label="Kelas yang ditugaskan kepada Guru"
      description="Guru hanya melihat kelas yang ditugaskan kepadanya dan dapat menyalin kode kelas."
      title="Kelas yang diampu"
    >
      <Table
        caption="Kelas yang ditugaskan kepada Guru"
        columns={columns}
        emptyMessage="Kelas yang diampu belum tersedia karena sumber data belum tersambung."
        getRowKey={(row) => row.id}
        rows={classRows}
      />
      <p aria-live="polite" className="mt-3 min-h-5 text-sm text-slate-600">{copyMessage}</p>
      <p className="text-sm leading-5 text-slate-600">
        Guru tidak dapat membuat, mengedit, menghapus kelas, atau mengubah status kodenya.
      </p>
    </Card>
  )
}
