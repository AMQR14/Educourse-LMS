import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import RoleDashboard from '@/components/dashboard/RoleDashboard'

// Menu siswa mengikuti kebutuhan belajar; route selain ringkasan tetap nonaktif sampai dibuat.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
]

export default function StudentDashboardPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Dashboard Siswa">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Agenda kelas, tugas, status pengumpulan, dan ujian berasal dari API Laravel.
        </p>
        <RoleDashboard role="siswa" />
      </div>
    </DashboardLayout>
  )
}
