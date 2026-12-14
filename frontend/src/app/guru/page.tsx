import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import RoleDashboard from '@/components/dashboard/RoleDashboard'

// Menu guru disiapkan per role; tujuan yang belum memiliki halaman tidak menjadi tautan aktif.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
]

export default function TeacherDashboardPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Dashboard Guru">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Ringkasan kelas yang diampu dan pengumpulan tugas yang menunggu penilaian.
        </p>
        <RoleDashboard role="guru" />
      </div>
    </DashboardLayout>
  )
}
