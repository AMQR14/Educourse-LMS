import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import ProfileWorkspace from '@/components/auth/ProfileWorkspace'

const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
  { label: 'Profil', icon: 'profile', href: '/siswa/profil' },
]

export default function StudentProfilePage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Profil Siswa">
      <div className="mx-auto max-w-4xl">
        <ProfileWorkspace role="siswa" />
      </div>
    </DashboardLayout>
  )
}
