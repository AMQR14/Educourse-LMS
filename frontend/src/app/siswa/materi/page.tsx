import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import Card from '@/components/ui/Card'
import Table, { type TableColumn } from '@/components/ui/Table'

// Tipe ini mendeskripsikan kolom tampilan, bukan format response backend.
type StudentMaterialRow = {
  id: number
  title: string
  className: string
  description: string
}

// Navigasi Siswa hanya mengaktifkan tujuan yang halamannya sudah tersedia.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
]

// Tabel menyiapkan informasi materi dan kelas tanpa membuat baris contoh.
const materialColumns: TableColumn<StudentMaterialRow>[] = [
  { key: 'title', header: 'Judul materi', cell: (row) => row.title },
  { key: 'className', header: 'Kelas', cell: (row) => row.className },
  { key: 'description', header: 'Informasi', cell: (row) => row.description },
]

// Daftar materi siswa bersifat tampilan saja sampai endpoint tersedia.
export default function StudentMaterialsPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Materi Siswa">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Materi dari kelas yang diikuti akan tampil di sini. Informasi dan akses belajar belum tersedia karena API belum tersambung.
        </p>

        <Card
          aria-label="Daftar materi Siswa"
          description="Materi dapat dipelajari setelah daftar dan sumber materinya tersedia."
          title="Materi pembelajaran"
        >
          <Table
            caption="Materi dari kelas yang diikuti Siswa"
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
