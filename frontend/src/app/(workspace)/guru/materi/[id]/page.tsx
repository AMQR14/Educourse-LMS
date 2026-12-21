import DashboardLayout from '@/components/layout/DashboardLayout'
import type { SidebarItem } from '@/components/layout/Sidebar'
import MaterialDetailPage from '@/components/materials/MaterialDetailPage'

const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/guru' },
  { label: 'Kelas', icon: 'classes', href: '/guru/kelas' },
  { label: 'Materi', icon: 'materials', href: '/guru/materi' },
  { label: 'Tugas', icon: 'tasks', href: '/guru/tugas' },
  { label: 'Ujian', icon: 'exams', href: '/guru/ujian' },
  { label: 'Profil', icon: 'profile', href: '/guru/profil' },
]

export default async function TeacherMaterialRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const materialId = Number(id)

  return <DashboardLayout navigationItems={navigationItems} pageTitle="Detail materi">
    {Number.isInteger(materialId) && materialId > 0
      ? <MaterialDetailPage materialId={materialId} role="guru" />
      : <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">ID materi tidak valid.</p>}
  </DashboardLayout>
}
