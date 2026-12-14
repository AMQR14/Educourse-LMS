import AdminLoginLogs from '@/components/dashboard/AdminLoginLogs'
import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'

const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/admin' },
  { label: 'Pengguna', icon: 'users', href: '/admin/pengguna' },
  { label: 'Kelas', icon: 'classes', href: '/admin/kelas' },
  { label: 'Aktivitas', icon: 'users', href: '/admin/aktivitas' },
]

export default function AdminActivityPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Aktivitas Pengguna">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Lihat dan cari riwayat login yang berhasil.
        </p>
        <AdminLoginLogs />
      </div>
    </DashboardLayout>
  )
}
