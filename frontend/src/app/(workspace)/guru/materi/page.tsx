import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import MaterialWorkspace from '@/components/materials/MaterialWorkspace'

// Admin tidak memiliki menu Materi; menu ini hanya dimasukkan pada navigasi Guru.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
  { label: 'Profil', icon: 'profile', href: '/guru/profil' },
]

export default function TeacherMaterialsPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Materi Guru">
      <div className="mx-auto max-w-5xl">
        <MaterialWorkspace role="guru" />
      </div>
    </DashboardLayout>
  )
}
