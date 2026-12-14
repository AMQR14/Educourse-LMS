import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import AdminDashboard from '@/components/dashboard/AdminDashboard'

const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/admin' },
  { label: 'Pengguna', icon: 'users', href: '/admin/pengguna' },
  { label: 'Kelas', icon: 'classes', href: '/admin/kelas' },
  { label: 'Aktivitas', icon: 'users', href: '/admin/aktivitas' },
]

export default function AdminDashboardPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Dashboard Admin">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Pantau pengguna, aktivitas login, kelas, dan progres pembelajaran.
        </p>
        <AdminDashboard />
      </div>
    </DashboardLayout>
  )
}
