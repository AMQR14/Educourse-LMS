import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import Card from '@/components/ui/Card'
import Table, { type TableColumn } from '@/components/ui/Table'

// Tipe ini adalah rancangan untuk isi tabel dan belum tentu sama dengan response API.
type TeacherMaterialRow = {
  id: number
  title: string
  className: string
  description: string
}

// Admin tidak memiliki menu Materi; menu ini hanya dimasukkan pada navigasi Guru.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
]

// Kolom menyiapkan daftar materi per kelas tanpa mengisi contoh materi.
const materialColumns: TableColumn<TeacherMaterialRow>[] = [
  { key: 'title', header: 'Judul materi', cell: (row) => row.title },
  { key: 'className', header: 'Kelas', cell: (row) => row.className },
  { key: 'description', header: 'Deskripsi', cell: (row) => row.description },
]

// Halaman hanya menampilkan kerangka daftar; CRUD menunggu kontrak API backend.
export default function TeacherMaterialsPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Materi Guru">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Daftar materi yang dibuat Guru akan tampil di sini. Pengelolaan materi belum tersedia karena API belum tersambung.
        </p>

        <Card
          aria-label="Daftar materi Guru"
          description="Materi dikelompokkan berdasarkan kelas setelah sumber data tersedia."
          title="Materi yang dibuat"
        >
          <Table
            caption="Daftar materi yang dibuat Guru"
            columns={materialColumns}
            emptyMessage="Materi belum tersedia karena sumber data belum tersambung."
            getRowKey={(row) => row.id}
            rows={[]}
          />
        </Card>
      </div>
    </DashboardLayout>
  )
}
