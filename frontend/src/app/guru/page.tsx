import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import Card from '@/components/ui/Card'
import Table, { type TableColumn } from '@/components/ui/Table'

type TeacherTaskRow = {
  task: string
  className: string
}

// Menu guru disiapkan per role; tujuan yang belum memiliki halaman tidak menjadi tautan aktif.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
]

// Bentuk kolom disiapkan tanpa mengisi tugas atau kelas rekaan.
const taskColumns: TableColumn<TeacherTaskRow>[] = [
  { key: 'task', header: 'Tugas', cell: (row) => row.task },
  { key: 'className', header: 'Kelas', cell: (row) => row.className },
]

// Dashboard Guru memberi tempat bagi tugas yang perlu diperiksa; data tetap kosong tanpa sumber nyata.
export default function TeacherDashboardPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Dashboard Guru">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Tampilan ringkasan Guru. Hak akses belum dihubungkan ke autentikasi dan data belum tersedia.
        </p>

        <Card
          aria-label="Tugas untuk diperiksa"
          description="Pengumpulan tugas akan muncul di sini setelah sumber data tersedia."
          title="Tugas untuk diperiksa"
        >
          <Table
            caption="Tugas yang perlu diperiksa"
            columns={taskColumns}
            emptyMessage="Belum ada pengumpulan tugas untuk ditampilkan."
            getRowKey={(row) => `${row.task}-${row.className}`}
            rows={[]}
          />
        </Card>
      </div>
    </DashboardLayout>
  )
}
