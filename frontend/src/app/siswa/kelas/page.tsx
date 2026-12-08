import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import StudentJoinClass from '@/components/classes/StudentJoinClass'
import StudentClassList from '@/components/classes/StudentClassList'
import Card from '@/components/ui/Card'

// Menu Kelas aktif; fitur siswa lainnya tetap nonaktif sampai halamannya dibuat.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
]

export default function StudentClassesPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Kelas Siswa">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Kelas yang diikuti dan informasi Guru dimuat dari API Laravel.
        </p>

        <Card
          aria-label="Daftar kelas siswa"
          description="Gabung dengan kode dari Guru atau keluar dari kelas yang diikuti."
          headerAction={<StudentJoinClass />}
          title="Kelas saya"
        >
          <StudentClassList />
        </Card>
      </div>
    </DashboardLayout>
  )
}
