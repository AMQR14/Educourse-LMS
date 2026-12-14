import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import TeacherExamFormPage from '@/components/exams/TeacherExamFormPage'

const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
]

export default async function EditTeacherExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const examId = Number(id)
  return <DashboardLayout navigationItems={navigationItems} pageTitle="Edit ujian">
    {Number.isInteger(examId) && examId > 0 ? <TeacherExamFormPage examId={examId} /> : <p className="rounded-lg bg-red-50 p-4 text-sm text-red-800">ID ujian tidak valid.</p>}
  </DashboardLayout>
}
