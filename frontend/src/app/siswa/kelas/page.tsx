import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import Card from '@/components/ui/Card'
import StudentJoinClass from '@/components/classes/StudentJoinClass'
import Table, { type TableColumn } from '@/components/ui/Table'

// Tipe ini mendeskripsikan kolom UI dan bukan kontrak response API.
type StudentClassRow = {
  id: number
  name: string
  teacher: string
  description: string
}

// Menu Kelas aktif; fitur siswa lainnya tetap nonaktif sampai halamannya dibuat.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
]

// Kolom menampilkan gambaran kelas yang diikuti tanpa membuat nama kelas atau guru contoh.
const classColumns: TableColumn<StudentClassRow>[] = [
  { key: 'name', header: 'Nama kelas', cell: (row) => row.name },
  { key: 'teacher', header: 'Guru', cell: (row) => row.teacher },
  { key: 'description', header: 'Deskripsi', cell: (row) => row.description },
]

// Siswa melihat area kelas yang diikuti; datanya tetap kosong sebelum API tersedia.
export default function StudentClassesPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Kelas Siswa">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Kelas yang diikuti Siswa akan tampil di sini setelah data tersedia.
        </p>

        <Card
          aria-label="Daftar kelas siswa"
          description="Daftar kelas yang diikuti akan tampil setelah sumber data tersedia."
          headerAction={<StudentJoinClass />}
          title="Kelas saya"
        >
          <Table
            caption="Kelas yang diikuti Siswa"
            columns={classColumns}
            emptyMessage="Daftar kelas belum tersedia karena sumber data belum tersambung."
            getRowKey={(row) => row.id}
            rows={[]}
          />
        </Card>
      </div>
    </DashboardLayout>
  )
}
