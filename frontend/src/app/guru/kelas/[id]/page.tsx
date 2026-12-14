import DashboardLayout from "@/components/layout/DashboardLayout";
import type { SidebarItem } from "@/components/layout/Sidebar";
import TeacherClassPage from "@/components/classes/TeacherClassPage";

const navigationItems: SidebarItem[] = [
  { label: "Ringkasan", icon: "dashboard", href: "/guru" },
  { label: "Kelas", icon: "classes", href: "/guru/kelas" },
  { label: "Materi", icon: "materials", href: "/guru/materi" },
  { label: "Tugas", icon: "tasks", href: "/guru/tugas" },
  { label: "Ujian", icon: "exams", href: "/guru/ujian" },
];

export default async function TeacherClassRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const classId = Number(id);

  return (
    <DashboardLayout navigationItems={navigationItems} pageTitle="Ruang Kelas">
      {Number.isInteger(classId) && classId > 0 ? (
        <TeacherClassPage classId={classId} />
      ) : (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          ID kelas tidak valid.
        </p>
      )}
    </DashboardLayout>
  );
}
