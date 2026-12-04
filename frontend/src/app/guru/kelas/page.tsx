import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import TeacherClassList from '@/components/classes/TeacherClassList'

// Hanya Ringkasan dan Kelas yang memiliki route aktif untuk role Guru saat ini.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
]

// Halaman Guru menggunakan komponen daftar yang hanya menyediakan aksi salin kode.
export default function TeacherClassesPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Kelas Guru">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Kelas yang diampu Guru akan ditampilkan di halaman ini. Data belum terhubung ke aplikasi.
        </p>

        <TeacherClassList />
      </div>
    </DashboardLayout>
  )
}
