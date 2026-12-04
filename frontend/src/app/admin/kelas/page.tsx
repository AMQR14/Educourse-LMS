import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import AdminClassManager from '@/components/classes/AdminClassManager'

// Menu Kelas aktif untuk admin; menu lain hanya aktif jika halamannya tersedia.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/admin' },
  { label: 'Pengguna', icon: 'users', disabled: true, statusLabel: 'Menyusul' },
  { label: 'Kelas', icon: 'classes', href: '/admin/kelas' },
]

// Route ini menata layout Admin dan memuat UI pengelolaan kelas yang interaktif.
export default function AdminClassesPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Kelas Admin">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Daftar kelas untuk pemantauan Admin. Data kelas belum terhubung ke aplikasi.
        </p>

        <AdminClassManager />
      </div>
    </DashboardLayout>
  )
}
