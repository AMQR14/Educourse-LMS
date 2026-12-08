import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import ExamWorkspace from '@/components/exams/ExamWorkspace'

// Menu Ujian aktif pada halaman Guru; fitur tujuan lain tetap tersedia sesuai route.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
]

export default function TeacherExamsPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Ujian">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Buat ujian draft, susun beberapa soal sekaligus, pantau hasil peserta, dan nilai jawaban esai.
        </p>
        <ExamWorkspace role="guru" />
      </div>
    </DashboardLayout>
  )
}
