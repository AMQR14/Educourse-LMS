import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import AdminUserManager from '@/components/users/AdminUserManager'

const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/admin' },
  { label: 'Pengguna', icon: 'users', href: '/admin/pengguna' },
  { label: 'Kelas', icon: 'classes', href: '/admin/kelas' },
  { label: 'Aktivitas', icon: 'users', href: '/admin/aktivitas' },
]

export default function AdminUsersPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Manajemen Pengguna">
      <div className="mx-auto max-w-6xl">
        <AdminUserManager />
      </div>
    </DashboardLayout>
  )
}
