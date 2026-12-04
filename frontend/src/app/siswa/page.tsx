import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import Card from '@/components/ui/Card'
import Table, { type TableColumn } from '@/components/ui/Table'

type StudentAgendaRow = {
  activity: string
  schedule: string
}

// Menu siswa mengikuti kebutuhan belajar; route selain ringkasan tetap nonaktif sampai dibuat.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
]

// Struktur kolom agenda tidak berisi jadwal contoh.
const agendaColumns: TableColumn<StudentAgendaRow>[] = [
  { key: 'activity', header: 'Kegiatan', cell: (row) => row.activity },
  { key: 'schedule', header: 'Jadwal', cell: (row) => row.schedule, className: 'whitespace-nowrap' },
]

// Dashboard Siswa menampilkan area agenda belajar tanpa membuat kelas, tugas, atau jadwal dummy.
export default function StudentDashboardPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Dashboard Siswa">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Tampilan ringkasan Siswa. Hak akses belum dihubungkan ke autentikasi dan data belum tersedia.
        </p>

        <Card
          aria-label="Agenda belajar siswa"
          description="Jadwal belajar akan tampil setelah sumber data tersedia."
          title="Agenda belajar"
        >
          <Table
            caption="Agenda belajar"
            columns={agendaColumns}
            emptyMessage="Belum ada kegiatan belajar untuk ditampilkan."
            getRowKey={(row) => `${row.activity}-${row.schedule}`}
            rows={[]}
          />
        </Card>
      </div>
    </DashboardLayout>
  )
}
