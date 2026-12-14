import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import TaskWorkspace from '@/components/tasks/TaskWorkspace'

// Tugas hanya diaktifkan pada navigasi Guru karena route Admin tidak dibuat.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
]

export default function TeacherTasksPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Tugas">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Buat dan kelola tugas, lihat pengumpulan siswa, lalu berikan nilai dan catatan.
        </p>
        <TaskWorkspace role="guru" />
      </div>
    </DashboardLayout>
  )
}
