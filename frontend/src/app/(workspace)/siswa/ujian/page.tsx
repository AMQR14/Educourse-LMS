import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import ExamWorkspace from '@/components/exams/ExamWorkspace'

// Menu Ujian aktif bagi Siswa pada route halaman ini.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
  { label: 'Profil', icon: 'profile', href: '/siswa/profil' },
]

export default function StudentExamsPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Ujian">
      <div className="mx-auto max-w-5xl">
        <ExamWorkspace role="siswa" />
      </div>
    </DashboardLayout>
  )
}
