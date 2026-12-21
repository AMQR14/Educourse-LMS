import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import TeacherExamFormPage from '@/components/exams/TeacherExamFormPage'

const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
  { label: 'Profil', icon: 'profile', href: '/guru/profil' },
]

export default function NewTeacherExamPage() {
  return <DashboardLayout navigationItems={navigationItems} pageTitle="Buat ujian"><TeacherExamFormPage /></DashboardLayout>
}
