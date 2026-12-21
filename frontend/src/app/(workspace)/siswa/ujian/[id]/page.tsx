import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import StudentExamPage from '@/components/exams/StudentExamPage'

const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/siswa' },
  { label: 'Kelas', icon: 'classes', href: '/siswa/kelas' },
  { label: 'Materi', icon: 'materials', href: '/siswa/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/siswa/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/siswa/ujian' },
  { label: 'Profil', icon: 'profile', href: '/siswa/profil' },
]

export default async function StudentExamRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const examId = Number(id)

  return <DashboardLayout navigationItems={navigationItems} pageTitle="Ujian">
    {Number.isInteger(examId) && examId > 0
      ? <StudentExamPage examId={examId} />
      : <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">ID ujian tidak valid.</p>}
  </DashboardLayout>
}
