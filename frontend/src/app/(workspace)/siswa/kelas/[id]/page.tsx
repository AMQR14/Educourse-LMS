import DashboardLayout from "@/components/layout/DashboardLayout";
import type { SidebarItem } from "@/components/layout/Sidebar";
import StudentClassPage from "@/components/classes/StudentClassPage";

const navigationItems: SidebarItem[] = [
  { label: "Ringkasan", icon: "dashboard", href: "/siswa" },
  { label: "Kelas", icon: "classes", href: "/siswa/kelas" },
  { label: "Materi", icon: "materials", href: "/siswa/materi" },
  { label: "Tugas", icon: "tasks", href: "/siswa/tugas" },
  { label: "Ujian", icon: "exams", href: "/siswa/ujian" },
];

export default async function StudentClassRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const classId = Number(id);

  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Ruang Kelas">
      {Number.isInteger(classId) && classId > 0 ? (
        <StudentClassPage classId={classId} />
      ) : (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          ID kelas tidak valid.
        </p>
      )}
    </DashboardLayout>
  );
}
