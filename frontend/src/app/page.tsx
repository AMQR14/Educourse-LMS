import { Bell, BookOpen, ClipboardCheck, FileQuestion } from 'lucide-react'
import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import ModalPreview from '@/components/ui/ModalPreview'
import Table, { type TableColumn } from '@/components/ui/Table'

// Contoh menu ini hanya untuk preview: hanya Ringkasan yang memiliki route aktif saat ini.
const previewNavigation: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/' },
  { label: 'Kelas', icon: 'classes', disabled: true, statusLabel: 'Menyusul' },
  { label: 'Materi', icon: 'materials', disabled: true, statusLabel: 'Menyusul' },
  { label: 'Tugas', icon: 'tasks', disabled: true, statusLabel: 'Menyusul' },
  { label: 'Ujian', icon: 'exams', disabled: true, statusLabel: 'Menyusul' },
]

// Konfigurasi kolom memperagakan Table tanpa membuat baris data contoh.
type TablePreviewRow = { item: string; status: string }

const previewColumns: TableColumn<TablePreviewRow>[] = [
  { key: 'item', header: 'Kolom item', cell: (row) => row.item },
  { key: 'status', header: 'Kolom status', cell: (row) => row.status },
]

export default function HomePage() {
  return (
    <DashboardLayout navigationItems={previewNavigation} pageTitle="Ringkasan">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm text-slate-600">
          Pratinjau antarmuka saja. Belum ada akun pengguna atau data kelas, tugas, materi, dan ujian dari backend.
        </p>

        <Card
          aria-label="Informasi pratinjau"
          description="Komponen dapat diperiksa tanpa data akun atau koneksi backend."
          headerAction={<ModalPreview />}
          title="Pratinjau komponen UI"
        >
          <div className="max-w-xl">
            <Input
              hint="Kolom ini hanya contoh tampilan dan belum mengirim atau menyimpan data."
              id="ui-preview-input"
              label="Kolom isian"
              placeholder="Contoh teks"
            />
          </div>

          <div className="mt-7">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-slate-900">Tabel kosong</h3>
              <p className="mt-1 text-xs text-slate-500">Belum ada baris karena data backend belum dihubungkan.</p>
            </div>
            <Table
              caption="Contoh struktur tabel tanpa data"
              columns={previewColumns}
              emptyMessage="Tidak ada data untuk ditampilkan."
              getRowKey={(row) => row.item}
              rows={[]}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 border-t border-slate-100 pt-4">
            <PreviewItem icon={BookOpen} label="Menu contoh" />
            <PreviewItem icon={ClipboardCheck} label="Belum ada data API" />
            <PreviewItem icon={FileQuestion} label="Fitur bertahap" />
          </div>
        </Card>

        <p className="mt-5 flex items-center gap-2 text-xs text-slate-500">
          <Bell aria-hidden="true" className="h-4 w-4" />
          Menu yang bertanda “Menyusul” belum memiliki halaman dan tidak dapat dibuka.
        </p>
      </div>
    </DashboardLayout>
  )
}

// Baris informasi kecil menjaga pesan preview konsisten tanpa memakai angka rekaan.
function PreviewItem({ icon: Icon, label }: { icon: typeof BookOpen; label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-slate-600">
      <Icon aria-hidden="true" className="h-4 w-4 text-blue-700" />
      <span>{label}</span>
    </div>
  )
}
