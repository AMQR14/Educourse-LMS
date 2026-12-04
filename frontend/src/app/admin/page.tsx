import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import Card from '@/components/ui/Card'
import Table, { type TableColumn } from '@/components/ui/Table'

type AdminActivityRow = {
  activity: string
  time: string
}

// Menu admin yang belum memiliki halaman tetap nonaktif; tidak ada route kosong yang dibuat.
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/admin' },
  { label: 'Pengguna', icon: 'users', disabled: true, statusLabel: 'Menyusul' },
  { label: 'Kelas', icon: 'classes', href: '/admin/kelas' },
]

// Kolom disiapkan untuk aktivitas nyata, tetapi rows tetap kosong sampai sumber data tersedia.
const activityColumns: TableColumn<AdminActivityRow>[] = [
  { key: 'activity', header: 'Aktivitas', cell: (row) => row.activity },
  { key: 'time', header: 'Waktu', cell: (row) => row.time, className: 'whitespace-nowrap' },
]

// Dashboard Admin adalah tampilan ringkasan; halaman ini tidak mengautentikasi atau mengambil data.
export default function AdminDashboardPage() {
  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Dashboard Admin">
      <div className="mx-auto max-w-5xl">
        <p className="mb-5 text-sm leading-6 text-slate-600">
          Tampilan ringkasan Admin. Hak akses belum dihubungkan ke autentikasi dan data belum tersedia.
        </p>

        <Card
          aria-label="Aktivitas terbaru admin"
          description="Aktivitas sistem ditampilkan setelah sumber data tersedia."
          title="Aktivitas terbaru"
        >
          <Table
            caption="Aktivitas terbaru"
            columns={activityColumns}
            emptyMessage="Belum ada aktivitas untuk ditampilkan."
            getRowKey={(row) => `${row.activity}-${row.time}`}
            rows={[]}
          />
        </Card>
      </div>
    </DashboardLayout>
  )
}
