import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import MaterialWorkspace from '@/components/materials/MaterialWorkspace'

// Navigasi Siswa hanya mengaktifkan tujuan yang halamannya sudah tersedia.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
  { label: 'Profil', icon: 'profile', href: '/siswa/profil' },
]

export default function StudentMaterialsPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Materi Siswa">
      <div className="mx-auto max-w-5xl">
        <MaterialWorkspace role="siswa" />
      </div>
    </DashboardLayout>
  )
}
