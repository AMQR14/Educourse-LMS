import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import Card from '@/components/ui/Card'
import Table, { type TableColumn } from '@/components/ui/Table'

// Tipe ini merancang isi tabel dan belum dipetakan ke response API.
type StudentExamRow = {
  id: number
  title: string
  className: string
  schedule: string
  duration: string
}

// Menu Ujian aktif bagi Siswa pada route halaman ini.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
]

// Kolom menyiapkan informasi jadwal ujian tanpa mengarang jadwal atau durasi.
const examColumns: TableColumn<StudentExamRow>[] = [
  { key: 'title', header: 'Ujian', cell: (row) => row.title },
  { key: 'className', header: 'Kelas', cell: (row) => row.className },
  { key: 'schedule', header: 'Jadwal', cell: (row) => row.schedule, className: 'whitespace-nowrap' },
  { key: 'duration', header: 'Durasi', cell: (row) => row.duration, className: 'whitespace-nowrap' },
]

// Halaman hanya menyiapkan daftar; detail, pengerjaan, dan hasil menunggu API.
export default function StudentExamsPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Ujian">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Halaman ini menampilkan ujian dari kelas yang diikuti. Informasi jadwal, pengerjaan, dan hasil belum tersedia karena API belum tersambung.
        </p>

        <Card
          aria-label="Daftar ujian Siswa"
          description="Jadwal dan durasi ujian akan tampil setelah sumber data tersedia."
          title="Ujian dari kelas saya"
        >
          <Table
            caption="Daftar ujian dari kelas yang diikuti Siswa"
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
