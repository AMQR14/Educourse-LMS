import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import RoleDashboard from '@/components/dashboard/RoleDashboard'

const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/admin' },
  { label: 'Pengguna', icon: 'users', href: '/admin/pengguna' },
  { label: 'Kelas', icon: 'classes', href: '/admin/kelas' },
]

export default function AdminDashboardPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Dashboard Admin">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Ringkasan akun dan status API Laravel.
        </p>
        <RoleDashboard role="admin" />
      </div>
    </DashboardLayout>
  )
}
