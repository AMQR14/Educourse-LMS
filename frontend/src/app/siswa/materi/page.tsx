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
]

export default function StudentMaterialsPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Materi Siswa">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Materi dari kelas yang kamu ikuti dimuat dari API Laravel dan dapat diunduh.
        </p>
        <MaterialWorkspace role="siswa" />
      </div>
    </DashboardLayout>
  )
}
