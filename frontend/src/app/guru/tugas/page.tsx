import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import Card from '@/components/ui/Card'
import Table, { type TableColumn } from '@/components/ui/Table'

// Tipe ini menjadi rancangan isi baris UI, bukan bentuk response API yang sudah dikonfirmasi.
type TeacherTaskRow = {
  id: number
  title: string
  className: string
  deadline: string
}

// Tugas hanya diaktifkan pada navigasi Guru karena route Admin tidak dibuat.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
]

// Kolom menyiapkan informasi tugas dan kelas tanpa membuat tugas atau tenggat contoh.
const taskColumns: TableColumn<TeacherTaskRow>[] = [
  { key: 'title', header: 'Judul tugas', cell: (row) => row.title },
  { key: 'className', header: 'Kelas', cell: (row) => row.className },
  { key: 'deadline', header: 'Tenggat', cell: (row) => row.deadline, className: 'whitespace-nowrap' },
]

// Halaman menyediakan kerangka daftar; aksi pengelolaan menunggu API tersedia.
export default function TeacherTasksPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Tugas">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Halaman ini digunakan Guru untuk melihat dan mengelola tugas. Data dan aksi pengelolaan belum tersedia karena API belum tersambung.
        </p>

        <Card
          aria-label="Daftar tugas Guru"
          description="Tugas dapat dikelompokkan berdasarkan kelas setelah sumber data tersedia."
          title="Daftar tugas"
        >
          <Table
            caption="Daftar tugas Guru"
            columns={taskColumns}
            emptyMessage="Daftar tugas belum tersedia karena sumber data belum tersambung."
            getRowKey={(row) => row.id}
            rows={[]}
          />
        </Card>
      </div>
    </DashboardLayout>
  )
}
