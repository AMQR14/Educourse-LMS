"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  BookOpen,
  ClipboardList,
  Copy,
  FileQuestion,
  GraduationCap,
  Pencil,
  UsersRound,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import type { ApiList, Kelas } from "@/lib/lms";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { useAuth } from "@/lib/auth";
import { LoadingSkeleton, SkeletonBlock } from "@/components/ui/Skeleton";
import AddStudentToClass from "@/components/classes/AddStudentToClass";

export default function TeacherClassList() {
  const { user } = useAuth();
  const [classes, setClasses] = useState<Kelas[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState("");
  const [editingClass, setEditingClass] = useState<Kelas | null>(null);
  const [className, setClassName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const loadClasses = useCallback(async () => {
    setLoading(true);
    setError(null);
    setFormError("");
    try {
      const response = await apiRequest<ApiList<Kelas>>("/kelas");
      const assigned = response.data.filter(
        (kelas) => kelas.guru_id === user?.id,
      );
      setClasses(assigned);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Kelas tidak dapat dimuat.",
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  async function copyClassCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopyMessage("Kode kelas disalin.");
    } catch {
      setCopyMessage("Browser tidak mengizinkan penyalinan kode.");
    }
  }

  function openEdit(kelas: Kelas) {
    setEditingClass(kelas);
    setClassName(kelas.nama);
    setDescription(kelas.deskripsi ?? "");
    setError(null);
    setNotice("");
  }

  async function saveClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingClass || saving) return;
    const nama = className.trim();
    if (!nama) {
      setFormError("Nama kelas wajib diisi.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const response = await apiRequest<{ message: string; data: Kelas }>(
        `/kelas/${editingClass.id}`,
        {
          method: "PUT",
          body: { nama, deskripsi: description.trim() || null },
        },
      );
      setClasses((current) =>
        current.map((kelas) =>
          kelas.id === editingClass.id ? { ...kelas, ...response.data } : kelas,
        ),
      );
      setNotice(response.message || "Informasi kelas berhasil diperbarui.");
      setEditingClass(null);
    } catch (requestError) {
      setFormError(
        requestError instanceof Error
          ? requestError.message
          : "Informasi kelas gagal disimpan.",
      );
    } finally {
      setSaving(false);
    }
  }

  const summaryOf = (kelas: Kelas) => ({
    students: kelas.siswa_count ?? 0,
    materials: kelas.materials_count ?? 0,
    tasks: kelas.tasks_count ?? 0,
    exams: kelas.exams_count ?? 0,
    pending: kelas.pending_submission_count ?? 0,
  });
  const primaryClass = classes[0];
  const totalSummary = classes.reduce(
    (acc, kelas) => {
      const s = summaryOf(kelas);
      return {
        students: acc.students + s.students,
        materials: acc.materials + s.materials,
        tasks: acc.tasks + s.tasks,
        exams: acc.exams + s.exams,
        pending: acc.pending + s.pending,
      };
    },
    { students: 0, materials: 0, tasks: 0, exams: 0, pending: 0 },
  );

  return (
    <Card
      aria-label="Kelas yang ditugaskan kepada Guru"
      description="Informasi utama kelas dan akses cepat untuk mengelola pembelajaran."
      title="Kelas yang diampu"
    >
      {error && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <span>{error}</span>
          <Button
            onClick={() => void loadClasses()}
            size="small"
            variant="secondary"
          >
            Coba lagi
          </Button>
        </div>
      )}
      {notice && (
        <p
          aria-live="polite"
          className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}
      {loading ? (
        <LoadingSkeleton label="Memuat kelas">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <SkeletonBlock className="size-11 rounded-lg" />
                <SkeletonBlock className="h-5 w-24 rounded-full" />
              </div>
              <SkeletonBlock className="mt-6 h-3 w-32" />
              <SkeletonBlock className="mt-2 h-7 w-2/3" />
              <SkeletonBlock className="mt-3 h-4 w-full" />
              <SkeletonBlock className="mt-2 h-4 w-4/5" />
              <SkeletonBlock className="mt-6 h-9 w-36 rounded-md" />
            </div>
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <SkeletonBlock className="h-4 w-24" />
                <SkeletonBlock className="mt-3 h-7 w-40" />
                <SkeletonBlock className="mt-3 h-3 w-full" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {Array.from({ length: 4 }, (_, index) => (
                  <div
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    key={index}
                  >
                    <SkeletonBlock className="h-4 w-16" />
                    <SkeletonBlock className="mt-3 h-5 w-10" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </LoadingSkeleton>
      ) : classes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center">
          <GraduationCap
            aria-hidden="true"
            className="mx-auto size-8 text-slate-400"
          />
          <p className="mt-3 font-medium text-slate-700">
            Belum ada kelas yang ditugaskan
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Hubungi Admin jika kelas belum muncul pada akun Anda.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className={classes.length === 1 ? "flex flex-col" : "space-y-4"}>
            {classes.map((kelas) => (
              <article
                className={`relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-white to-teal-50 p-5 shadow-sm ${classes.length === 1 ? "flex flex-1 flex-col" : ""}`.trim()}
                key={kelas.id}
              >
                <div className="absolute -right-10 -top-10 size-32 rounded-full bg-teal-100/70" />
                <div className="relative flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-4">
                    <div className="grid size-11 place-items-center rounded-lg bg-teal-700 text-white">
                      <GraduationCap aria-hidden="true" className="size-6" />
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {classes.length > 1 && (
                        <span className="rounded-full bg-white/80 px-3 py-1 font-mono text-xs font-semibold text-slate-700">
                          {kelas.kode}
                        </span>
                      )}
                      <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-teal-800">
                        Kelas aktif
                      </span>
                    </div>
                  </div>
                  <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-teal-700">
                    Kelas yang diampu
                  </p>
                  <h3 className="mt-1 text-2xl font-bold text-slate-900">
                    {kelas.nama}
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                    {kelas.deskripsi ||
                      "Belum ada deskripsi kelas. Tambahkan deskripsi agar siswa lebih memahami kelas ini."}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
                    <Link
                      className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-300 bg-white px-5 text-base font-medium text-slate-700 transition hover:bg-slate-50"
                      href={`/guru/kelas/${kelas.id}`}
                    >
                      Buka ruang kelas
                    </Link>
                    <AddStudentToClass
                      classId={kelas.id}
                      onAdded={() =>
                        setClasses((current) =>
                          current.map((item) =>
                            item.id === kelas.id
                              ? {
                                  ...item,
                                  siswa_count: (item.siswa_count ?? 0) + 1,
                                }
                              : item,
                          ),
                        )
                      }
                    />
                    <Button
                      disabled={kelas.guru_id !== user?.id}
                      onClick={() => openEdit(kelas)}
                      variant="secondary"
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                      Edit kelas
                    </Button>
                    <Button
                      disabled={!kelas.kode}
                      onClick={() => void copyClassCode(kelas.kode)}
                      variant="quiet"
                    >
                      <Copy aria-hidden="true" className="size-4" />
                      Salin kode
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <aside className="space-y-4">
            {classes.length === 1 && primaryClass ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-600">Kode kelas</p>
                <p className="mt-2 break-all font-mono text-2xl font-bold tracking-widest text-slate-900">
                  {primaryClass.kode}
                </p>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Bagikan kode ini kepada siswa agar mereka dapat bergabung.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-600">Kode kelas</p>
                <ul className="mt-3 space-y-2">
                  {classes.map((kelas) => (
                    <li
                      className="flex items-center justify-between gap-2 text-sm"
                      key={kelas.id}
                    >
                      <span className="truncate font-medium text-slate-700">
                        {kelas.nama}
                      </span>
                      <span className="shrink-0 font-mono font-bold tracking-wider text-slate-900">
                        {kelas.kode}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs leading-5 text-slate-500">
                  Bagikan kode ini kepada siswa agar mereka dapat bergabung.
                </p>
              </div>
            )}
            {classes.length > 1 && (
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["Siswa", totalSummary.students, UsersRound, false, null],
                    ["Materi", totalSummary.materials, BookOpen, false, "/guru/materi"],
                    ["Tugas", totalSummary.tasks, ClipboardList, false, "/guru/tugas"],
                    ["Ujian", totalSummary.exams, FileQuestion, false, "/guru/ujian"],
                    ["Perlu dinilai", totalSummary.pending, ClipboardList, true, "/guru/tugas"],
                  ] as const
                ).map(([label, value, Icon, fullWidth, href]) =>
                  href ? (
                    <Link
                      className={`rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-teal-300 hover:bg-teal-50 ${fullWidth ? "col-span-2" : ""}`.trim()}
                      href={href}
                      key={label}
                    >
                      <Icon aria-hidden="true" className="size-4 text-teal-700" />
                      <p className="mt-2 text-xl font-bold text-slate-900">
                        {value}
                      </p>
                      <p className="text-xs text-slate-500">{label}</p>
                    </Link>
                  ) : (
                    <div
                      className={`rounded-xl border border-slate-200 bg-slate-50 p-4 ${fullWidth ? "col-span-2" : ""}`.trim()}
                      key={label}
                    >
                      <Icon aria-hidden="true" className="size-4 text-teal-700" />
                      <p className="mt-2 text-xl font-bold text-slate-900">
                        {value}
                      </p>
                      <p className="text-xs text-slate-500">{label}</p>
                    </div>
                  ),
                )}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Link
                className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:bg-teal-50"
                href="/guru/materi"
              >
                <BookOpen
                  aria-hidden="true"
                  className="mb-2 size-5 text-teal-700"
                />
                Tambah materi
              </Link>
              <Link
                className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:bg-teal-50"
                href="/guru/tugas"
              >
                <ClipboardList
                  aria-hidden="true"
                  className="mb-2 size-5 text-teal-700"
                />
                Buat tugas
              </Link>
              <Link
                className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:bg-teal-50"
                href="/guru/ujian"
              >
                <FileQuestion
                  aria-hidden="true"
                  className="mb-2 size-5 text-teal-700"
                />
                Buat ujian
              </Link>
              <Link
                className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:bg-teal-50"
                href="/guru/tugas"
              >
                <ClipboardList
                  aria-hidden="true"
                  className="mb-2 size-5 text-teal-700"
                />
                Periksa tugas
              </Link>
            </div>
          </aside>
        </div>
      )}
      {classes.length === 1 && primaryClass && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {(
            [
              ["Siswa", summaryOf(primaryClass).students, UsersRound, null],
              ["Materi", summaryOf(primaryClass).materials, BookOpen, "/guru/materi"],
              ["Tugas", summaryOf(primaryClass).tasks, ClipboardList, "/guru/tugas"],
              ["Ujian", summaryOf(primaryClass).exams, FileQuestion, "/guru/ujian"],
              ["Perlu dinilai", summaryOf(primaryClass).pending, ClipboardList, "/guru/tugas"],
            ] as const
          ).map(([label, value, Icon, href]) =>
            href ? (
              <Link
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-teal-300 hover:bg-teal-50"
                href={href}
                key={label}
              >
                <Icon aria-hidden="true" className="size-4 text-teal-700" />
                <p className="mt-2 text-xl font-bold text-slate-900">{value}</p>
                <p className="text-xs text-slate-500">{label}</p>
              </Link>
            ) : (
              <div
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                key={label}
              >
                <Icon aria-hidden="true" className="size-4 text-teal-700" />
                <p className="mt-2 text-xl font-bold text-slate-900">{value}</p>
                <p className="text-xs text-slate-500">{label}</p>
              </div>
            ),
          )}
        </div>
      )}
      <p aria-live="polite" className="mt-3 min-h-5 text-sm text-slate-600">
        {copyMessage}
      </p>
      <Modal
        description="Hanya nama dan deskripsi yang dikirim. Kode dan guru pengampu tetap dikelola backend."
        footer={
          <>
            <Button
              disabled={saving}
              onClick={() => setEditingClass(null)}
              variant="secondary"
            >
              Batal
            </Button>
            <Button disabled={saving} form="teacher-class-edit" type="submit">
              {saving ? "Menyimpan…" : "Simpan perubahan"}
            </Button>
          </>
        }
        isOpen={Boolean(editingClass)}
        onClose={() => {
          if (!saving) setEditingClass(null);
        }}
        title="Edit informasi kelas"
      >
        <form
          className="space-y-4"
          id="teacher-class-edit"
          onSubmit={saveClass}
        >
          <Input
            id="teacher-class-name"
            label="Nama kelas"
            onChange={(event) => setClassName(event.target.value)}
            required
            value={className}
          />
          <label
            className="block text-sm font-medium"
            htmlFor="teacher-class-description"
          >
            Deskripsi
            <textarea
              className="mt-1 block min-h-24 w-full rounded-md border border-slate-300 p-3"
              id="teacher-class-description"
              onChange={(event) => setDescription(event.target.value)}
              value={description}
            />
          </label>
          {formError && (
            <p
              aria-live="polite"
              className="rounded-md bg-red-50 p-3 text-sm text-red-800"
              role="alert"
            >
              {formError}
            </p>
          )}
          {editingClass && (
            <p className="text-xs text-slate-500">
              Kode kelas: <span className="font-mono">{editingClass.kode}</span>
            </p>
          )}
        </form>
      </Modal>
    </Card>
  );
}
