import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import Card from '@/components/ui/Card'
import Table, { type TableColumn } from '@/components/ui/Table'

// Tipe ini menyiapkan bentuk baris UI dan bukan kontrak response API.
type TeacherExamRow = {
  id: number
  title: string
  className: string
  schedule: string
}

// Menu Ujian aktif pada halaman Guru; fitur tujuan lain tetap tersedia sesuai route.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
]

// Kolom menyiapkan daftar ujian per kelas tanpa mengisi ujian atau jadwal contoh.
const examColumns: TableColumn<TeacherExamRow>[] = [
  { key: 'title', header: 'Judul ujian', cell: (row) => row.title },
  { key: 'className', header: 'Kelas', cell: (row) => row.className },
  { key: 'schedule', header: 'Jadwal', cell: (row) => row.schedule, className: 'whitespace-nowrap' },
]

// Halaman hanya menyiapkan daftar; pengaturan dan penilaian belum terhubung API.
export default function TeacherExamsPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Ujian">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Halaman ini menjadi tempat Guru mengelola ujian. Data dan fitur pengelolaan belum tersedia karena API belum tersambung.
        </p>

        <Card
          aria-label="Daftar ujian Guru"
          description="Ujian akan dikelompokkan berdasarkan kelas setelah sumber data tersedia."
          title="Daftar ujian"
        >
          <Table
            caption="Daftar ujian Guru"
            columns={examColumns}
            emptyMessage="Daftar ujian belum tersedia karena sumber data belum tersambung."
            getRowKey={(row) => row.id}
            rows={[]}
          />
        </Card>
      </div>
    </DashboardLayout>
  )
}
