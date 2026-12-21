import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import TaskWorkspace from '@/components/tasks/TaskWorkspace'

// Menu Tugas aktif untuk Siswa; Admin tidak memiliki halaman maupun item menu Tugas.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
  { label: 'Profil', icon: 'profile', href: '/siswa/profil' },
]

export default function StudentTasksPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Tugas">
      <div className="mx-auto max-w-5xl">
        <TaskWorkspace role="siswa" />
      </div>
    </DashboardLayout>
  )
}
