"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  Archive,
  BookOpen,
  Pencil,
  Trash2,
  UserPlus,
  UserRound,
} from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import type { ApiItem, ApiList, Kelas, Paginated, UserRecord } from "@/lib/lms";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useConfirm } from "@/components/ui/ConfirmDialogProvider";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import SelectField from "@/components/ui/SelectField";

type ClassFormValues = { nama: string; deskripsi: string; guru_id: string };
type ClassStudent = Pick<UserRecord, "id" | "nama" | "email" | "nis">;

function messageFrom(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) return error.message;
  return error instanceof Error ? error.message : "Permintaan kelas gagal.";
}

export default function AdminClassManager() {
  const confirm = useConfirm();
  const [classes, setClasses] = useState<Kelas[]>([]);
  const [teachers, setTeachers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeClass, setActiveClass] = useState<Kelas | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [values, setValues] = useState<ClassFormValues>({
    nama: "",
    deskripsi: "",
    guru_id: "",
  });
  const [search, setSearch] = useState("");
  const [rosterClass, setRosterClass] = useState<Kelas | null>(null);
  const [students, setStudents] = useState<ClassStudent[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [rosterNotice, setRosterNotice] = useState<string | null>(null);
  const [rosterSaving, setRosterSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [classResponse, userResponse] = await Promise.all([
        apiRequest<ApiList<Kelas>>("/kelas"),
        apiRequest<Paginated<UserRecord>>("/users?role=guru&per_page=100"),
      ]);
      setClasses(classResponse.data);
      setTeachers(userResponse.data);
    } catch (loadError) {
      setError(messageFrom(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const unassignedTeachers = useMemo(
    () =>
      teachers.filter(
        (teacher) =>
          !classes.some(
            (kelas) =>
              kelas.guru_id === teacher.id && kelas.id !== activeClass?.id,
          ),
      ),
    [activeClass?.id, classes, teachers],
  );

  function openCreate() {
    setActiveClass(null);
    setValues({ nama: "", deskripsi: "", guru_id: "" });
    setError(null);
    setNotice(null);
    setIsOpen(true);
  }

  function openEdit(kelas: Kelas) {
    setActiveClass(kelas);
    setValues({
      nama: kelas.nama,
      deskripsi: kelas.deskripsi ?? "",
      guru_id: kelas.guru_id?.toString() ?? "",
    });
    setError(null);
    setNotice(null);
    setIsOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        nama: values.nama.trim(),
        deskripsi: values.deskripsi.trim() || null,
      };
      if (!activeClass) {
        if (!values.guru_id) throw new Error("Pilih Guru pengampu kelas.");
        const created = await apiRequest<ApiItem<Kelas>>("/kelas", {
          method: "POST",
          body: { ...payload, guru_id: Number(values.guru_id) },
        });
        setNotice(`Kelas dibuat. Kode otomatis: ${created.data.kode}`);
      } else {
        await apiRequest<ApiItem<Kelas>>(`/kelas/${activeClass.id}`, {
          method: "PUT",
          body: payload,
        });
        if (values.guru_id && Number(values.guru_id) !== activeClass.guru_id) {
          await apiRequest<ApiItem<Kelas>>(`/kelas/${activeClass.id}/guru`, {
            method: "PUT",
            body: { guru_id: Number(values.guru_id) },
          });
        }
        setNotice("Informasi kelas berhasil diperbarui.");
      }
      setIsOpen(false);
      await loadData();
    } catch (saveError) {
      setError(messageFrom(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function archiveClass(kelas: Kelas) {
    if (
      !(await confirm({
        title: "Arsipkan kelas?",
        message: `Kelas “${kelas.nama}” akan diarsipkan.`,
        confirmLabel: "Arsipkan",
        tone: "danger",
      }))
    )
      return;
    setError(null);
    setNotice(null);
    try {
      const result = await apiRequest<{ message: string }>(
        `/kelas/${kelas.id}`,
        { method: "DELETE" },
      );
      setNotice(result.message);
      await loadData();
    } catch (deleteError) {
      setError(messageFrom(deleteError));
    }
  }

  async function openRoster(kelas: Kelas) {
    setRosterClass(kelas);
    setSelectedStudent("");
    setRosterError(null);
    setRosterNotice(null);
    setRosterLoading(true);
    try {
      const [members, availableStudents] = await Promise.all([
        apiRequest<{ data: ClassStudent[] }>(`/kelas/${kelas.id}/anggota`),
        apiRequest<Paginated<UserRecord>>("/users?role=siswa&per_page=100"),
      ]);
      setStudents(availableStudents.data);
      setRosterClass({ ...kelas, siswa_count: members.data.length });
      setRosterMembers(members.data);
    } catch (loadError) {
      setRosterError(messageFrom(loadError));
    } finally {
      setRosterLoading(false);
    }
  }

  const [rosterMembers, setRosterMembers] = useState<ClassStudent[]>([]);

  async function addStudent() {
    if (!rosterClass || !selectedStudent || rosterSaving) return;
    setRosterSaving(true);
    setRosterError(null);
    setRosterNotice(null);
    try {
      await apiRequest(`/kelas/${rosterClass.id}/anggota`, {
        method: "POST",
        body: { user_id: Number(selectedStudent) },
      });
      const student = students.find(
        (item) => item.id === Number(selectedStudent),
      );
      if (student)
        setRosterMembers((current) =>
          [...current, student].sort((a, b) => a.nama.localeCompare(b.nama)),
        );
      setRosterClass((current) =>
        current
          ? { ...current, siswa_count: (current.siswa_count ?? 0) + 1 }
          : current,
      );
      setClasses((current) =>
        current.map((kelas) =>
          kelas.id === rosterClass.id
            ? { ...kelas, siswa_count: (kelas.siswa_count ?? 0) + 1 }
            : kelas,
        ),
      );
      setSelectedStudent("");
      setRosterNotice("Siswa berhasil ditambahkan ke kelas.");
    } catch (addError) {
      setRosterError(messageFrom(addError));
    } finally {
      setRosterSaving(false);
    }
  }

  async function removeStudent(student: ClassStudent) {
    if (
      !rosterClass ||
      !(await confirm({
        title: "Keluarkan siswa dari kelas?",
        message: `${student.nama} akan dikeluarkan dari ${rosterClass.nama}.`,
        confirmLabel: "Keluarkan",
        tone: "danger",
      }))
    )
      return;
    setRosterSaving(true);
    setRosterError(null);
    try {
      await apiRequest(`/kelas/${rosterClass.id}/anggota/${student.id}`, {
        method: "DELETE",
      });
      setRosterMembers((current) =>
        current.filter((item) => item.id !== student.id),
      );
      setRosterClass((current) =>
        current
          ? {
              ...current,
              siswa_count: Math.max(0, (current.siswa_count ?? 1) - 1),
            }
          : current,
      );
      setClasses((current) =>
        current.map((kelas) =>
          kelas.id === rosterClass.id
            ? {
                ...kelas,
                siswa_count: Math.max(0, (kelas.siswa_count ?? 1) - 1),
              }
            : kelas,
        ),
      );
      setRosterNotice("Siswa berhasil dikeluarkan dari kelas.");
    } catch (removeError) {
      setRosterError(messageFrom(removeError));
    } finally {
      setRosterSaving(false);
    }
  }

  const visibleClasses = classes.filter((kelas) => {
    const teacherName =
      kelas.guru?.nama ??
      teachers.find((teacher) => teacher.id === kelas.guru_id)?.nama ??
      "";
    return `${kelas.nama} ${kelas.deskripsi ?? ""} ${teacherName} ${kelas.kode}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });

  return (
    <>
      <Card
        aria-label="Pengelolaan kelas oleh Admin"
        description="Kode kelas dibuat otomatis oleh backend."
        headerAction={<Button onClick={openCreate}>Tambah Kelas</Button>}
        title="Semua kelas"
      >
        {error && (
          <p
            aria-live="polite"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            role="alert"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            aria-live="polite"
            className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
          >
            {notice}
          </p>
        )}
        {!loading && classes.length > 0 && (
          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <Input
              id="class-search"
              label="Cari kelas"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nama kelas, Guru, kode"
              value={search}
            />
            <p className="pb-2 text-sm text-slate-500">
              {classes.length} kelas ·{" "}
              {classes.filter((kelas) => kelas.guru_id !== null).length}{" "}
              ditugaskan
            </p>
          </div>
        )}
        {loading ? (
          <CardGridSkeleton
            count={3}
            label="Memuat kelas"
            cardClassName="flex min-h-60 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
          />
        ) : visibleClasses.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center">
            <BookOpen
              aria-hidden="true"
              className="mx-auto size-8 text-slate-400"
            />
            <p className="mt-3 font-medium text-slate-700">
              {classes.length
                ? "Tidak ada kelas yang cocok"
                : "Belum ada kelas"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {classes.length
                ? "Ubah pencarian untuk menemukan kelas."
                : "Buat kelas baru untuk mulai mengatur pembelajaran."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleClasses.map((kelas) => {
              const teacherName =
                kelas.guru?.nama ??
                teachers.find((teacher) => teacher.id === kelas.guru_id)
                  ?.nama ??
                "Belum ditugaskan";
              return (
                <article
                  className="flex min-h-60 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-200 hover:shadow-md"
                  key={kelas.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-10 place-items-center rounded-lg bg-teal-50 text-teal-800">
                      <BookOpen aria-hidden="true" className="size-5" />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${kelas.guru_id ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}
                    >
                      {kelas.guru_id ? "Aktif" : "Belum ditugaskan"}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {kelas.nama}
                  </h3>
                  <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-600">
                    {kelas.deskripsi || "Tidak ada deskripsi kelas."}
                  </p>
                  <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                    <UserRound aria-hidden="true" className="size-4" />
                    {teacherName}
                  </p>
                  <p className="mt-3 font-mono text-sm font-bold tracking-wider text-slate-700">
                    Kode {kelas.kode}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    {kelas.siswa_count ?? 0} siswa terdaftar
                  </p>
                  <div className="mt-auto grid grid-cols-2 gap-x-2 gap-y-1 border-t border-slate-100 pt-4">
                    <Button
                      onClick={() => void openRoster(kelas)}
                      size="small"
                      variant="secondary"
                    >
                      <UserPlus aria-hidden="true" className="size-4" />
                      Siswa
                    </Button>
                    <Button
                      onClick={() => openEdit(kelas)}
                      size="small"
                      variant="secondary"
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                      Edit
                    </Button>
                    <Button
                      className="justify-self-start"
                      onClick={() => void archiveClass(kelas)}
                      size="small"
                      variant="quiet"
                    >
                      <Archive aria-hidden="true" className="size-4" />
                      Arsipkan
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Card>
      <Modal
        description={
          activeClass
            ? "Perbarui informasi dan penugasan guru."
            : "Pilih Guru yang belum ditugaskan ke kelas lain."
        }
        footer={
          <>
            <Button
              disabled={saving}
              onClick={() => setIsOpen(false)}
              variant="secondary"
            >
              Batal
            </Button>
            <Button
              disabled={
                saving || (!activeClass && unassignedTeachers.length === 0)
              }
              form="class-form"
              type="submit"
            >
              {saving
                ? "Menyimpan…"
                : activeClass
                  ? "Simpan perubahan"
                  : "Buat kelas"}
            </Button>
          </>
        }
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={activeClass ? "Edit kelas" : "Tambah kelas"}
      >
        <form
          className="space-y-4 pb-8"
          id="class-form"
          onSubmit={handleSubmit}
        >
          <Input
            autoComplete="off"
            id="class-name"
            label="Nama kelas"
            onChange={(event) =>
              setValues({ ...values, nama: event.target.value })
            }
            required
            value={values.nama}
          />
          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-800"
              htmlFor="class-description"
            >
              Deskripsi (opsional)
            </label>
            <textarea
              className="block min-h-24 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              id="class-description"
              onChange={(event) =>
                setValues({ ...values, deskripsi: event.target.value })
              }
              value={values.deskripsi}
            />
          </div>
          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-800"
              htmlFor="class-teacher"
            >
              Guru pengampu
            </label>
            <SelectField
              id="class-teacher"
              onChange={(guru_id) => setValues({ ...values, guru_id })}
              options={[
                {
                  value: "",
                  label: unassignedTeachers.length
                    ? "Pilih Guru"
                    : "Belum ada Guru yang tersedia",
                },
                ...unassignedTeachers.map((teacher) => ({
                  value: String(teacher.id),
                  label: `${teacher.nama} · ${teacher.email}`,
                })),
              ]}
              required
              value={values.guru_id}
            />
          </div>
          {activeClass && (
            <p className="rounded bg-slate-50 p-3 text-sm text-slate-600">
              Kode kelas:{" "}
              <strong className="font-mono">{activeClass.kode}</strong> · Kode
              dikelola backend.
            </p>
          )}
          {error && (
            <p className="text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
        </form>
      </Modal>
      <Modal
        description={`Daftar siswa dan pendaftaran kelas ${rosterClass?.nama ?? ""}.`}
        footer={
          <Button onClick={() => setRosterClass(null)} variant="secondary">
            Tutup
          </Button>
        }
        isOpen={rosterClass !== null}
        onClose={() => setRosterClass(null)}
        title={`Siswa kelas${rosterClass ? ` · ${rosterClass.nama}` : ""}`}
      >
        {rosterError && (
          <p
            className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            role="alert"
          >
            {rosterError}
          </p>
        )}
        {rosterNotice && (
          <p
            aria-live="polite"
            className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
          >
            {rosterNotice}
          </p>
        )}
        <form
          className="mb-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            void addStudent();
          }}
        >
          <label
            className="flex-1 text-sm font-medium text-slate-800"
            htmlFor="enroll-student"
          >
            Tambahkan siswa
            <SelectField
              className="mt-1.5"
              id="enroll-student"
              onChange={setSelectedStudent}
              options={[
                { value: "", label: "Pilih siswa" },
                ...students
                  .filter(
                    (student) =>
                      !rosterMembers.some((member) => member.id === student.id),
                  )
                  .map((student) => ({
                    value: String(student.id),
                    label: `${student.nama} · ${student.email}`,
                  })),
              ]}
              value={selectedStudent}
            />
          </label>
          <div className="flex items-end">
            <Button
              disabled={!selectedStudent || rosterSaving || rosterLoading}
              type="submit"
            >
              <UserPlus aria-hidden="true" className="size-4" />
              Tambah
            </Button>
          </div>
        </form>
        <p className="mb-2 text-sm font-semibold text-slate-700">
          {rosterClass?.siswa_count ?? 0} siswa
        </p>
        {rosterLoading ? (
          <p className="py-6 text-center text-sm text-slate-500">
            Memuat daftar siswa…
          </p>
        ) : rosterMembers.length === 0 ? (
          <p className="rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-500">
            Belum ada siswa di kelas ini.
          </p>
        ) : (
          <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {rosterMembers.map((student) => (
              <li
                className="flex items-center justify-between gap-3 py-3"
                key={student.id}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {student.nama}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {student.email}
                    {student.nis ? ` · NIS ${student.nis}` : ""}
                  </p>
                </div>
                <Button
                  disabled={rosterSaving}
                  onClick={() => void removeStudent(student)}
                  size="small"
                  variant="quiet"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  Keluarkan
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </>
  );
}
