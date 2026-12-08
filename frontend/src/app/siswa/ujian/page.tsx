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
]

export default function StudentExamsPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Ujian">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Kerjakan ujian kelas yang tersedia. Jawaban disimpan otomatis dan attempt aktif dapat dilanjutkan sesuai API.
        </p>
        <ExamWorkspace role="siswa" />
      </div>
    </DashboardLayout>
  )
}
