import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import AdminClassManager from '@/components/classes/AdminClassManager'

// Menu Admin mengarah ke halaman yang sudah tersedia.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/admin' },
  { label: 'Pengguna', icon: 'users', href: '/admin/pengguna' },
  { label: 'Kelas', icon: 'classes', href: '/admin/kelas' },
  { label: 'Aktivitas', icon: 'users', href: '/admin/aktivitas' },
]

// Route ini menata layout Admin dan memuat UI pengelolaan kelas yang interaktif.
export default function AdminClassesPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Kelas Admin">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Admin dapat membuat kelas, menugaskan Guru, dan melihat kode kelas yang dibuat backend.
        </p>

        <AdminClassManager />
      </div>
    </DashboardLayout>
  )
}
