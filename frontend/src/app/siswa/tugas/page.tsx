import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import Card from '@/components/ui/Card'
import Table, { type TableColumn } from '@/components/ui/Table'

// Tipe ini untuk menyusun tampilan dan belum dipetakan ke response API.
type StudentTaskRow = {
  id: number
  title: string
  className: string
  deadline: string
  submissionStatus: string
}

// Menu Tugas aktif untuk Siswa; Admin tidak memiliki halaman maupun item menu Tugas.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
]

// Kolom menyiapkan ringkasan tugas dan status pengumpulan tanpa data rekaan.
const taskColumns: TableColumn<StudentTaskRow>[] = [
  { key: 'title', header: 'Tugas', cell: (row) => row.title },
  { key: 'className', header: 'Kelas', cell: (row) => row.className },
  { key: 'deadline', header: 'Tenggat', cell: (row) => row.deadline, className: 'whitespace-nowrap' },
  { key: 'submissionStatus', header: 'Status pengumpulan', cell: (row) => row.submissionStatus },
]

// Halaman siswa hanya menampilkan kerangka; detail dan pengumpulan belum bisa dilakukan.
export default function StudentTasksPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Tugas">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Halaman ini menampilkan tugas dari kelas yang diikuti. Detail dan pengumpulan tugas belum tersedia karena API belum tersambung.
        </p>

        <Card
          aria-label="Daftar tugas Siswa"
          description="Tenggat dan status pengumpulan akan tampil setelah sumber data tersedia."
          title="Tugas dari kelas saya"
        >
          <Table
            caption="Daftar tugas dari kelas yang diikuti Siswa"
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
