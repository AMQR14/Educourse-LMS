"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarClock,
  ClipboardList,
  Download,
  FileQuestion,
  FileText,
  GraduationCap,
  Send,
} from "lucide-react";
import ProfileAvatar from "@/components/auth/ProfileAvatar";
import { apiRequest, saveDownload } from "@/lib/api";
import type {
  ApiItem,
  ApiList,
  HasilUjian,
  Kelas,
  Pengumpulan,
  Tugas,
  Ujian,
  UploadMateri,
} from "@/lib/lms";
import { formatDate, formatExamDate, parseLocalDateTime } from "@/lib/lms";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { LoadingSkeleton, SkeletonBlock } from "@/components/ui/Skeleton";
import { FilePreview } from "@/components/ui/FileUploadField";
import { BackButton, BackLink } from "@/components/ui/BackLink";

type ClassEvent =
  | { type: "material"; id: number; date: string; data: UploadMateri }
  | { type: "task"; id: number; date: string; data: Tugas }
  | { type: "exam"; id: number; date: string; data: Ujian };

type Props = { classId: number };

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Konten kelas gagal dimuat.";

export default function StudentClassPage({ classId }: Props) {
  const router = useRouter();
  const [kelas, setKelas] = useState<Kelas | null>(null);
  const [materials, setMaterials] = useState<UploadMateri[]>([]);
  const [tasks, setTasks] = useState<Tugas[]>([]);
  const [exams, setExams] = useState<Ujian[]>([]);
  const [submissions, setSubmissions] = useState<Record<number, Pengumpulan | null>>({});
  const [examResults, setExamResults] = useState<Record<number, HasilUjian | null>>({});
  const [hiddenExamResults, setHiddenExamResults] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadClass = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [classResponse, materialResponse, taskResponse, examResponse] =
        await Promise.all([
          apiRequest<ApiItem<Kelas>>(`/kelas/${classId}`),
          apiRequest<ApiList<UploadMateri>>(`/kelas/${classId}/uploads`),
          apiRequest<ApiList<Tugas>>(`/kelas/${classId}/tugas`),
          apiRequest<ApiList<Ujian>>(`/kelas/${classId}/ujian`),
        ]);
      const taskSubmissions = taskResponse.data.map((task) => [
        task.id,
        task.pengumpulan?.[0] ?? null,
      ] as const);
      const examAttempts = examResponse.data.map((exam) => ({
        id: exam.id,
        result: exam.hasil_saya ?? null,
        hidden: exam.hasil_disembunyikan ?? false,
      }));
      setKelas(classResponse.data);
      setMaterials(materialResponse.data);
      setTasks(taskResponse.data);
      setExams(examResponse.data);
      setSubmissions(Object.fromEntries(taskSubmissions));
      setExamResults(Object.fromEntries(examAttempts.map(({ id, result }) => [id, result])));
      setHiddenExamResults(Object.fromEntries(examAttempts.map(({ id, hidden }) => [id, hidden])));
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    void loadClass();
  }, [loadClass]);

  const timeline = useMemo<ClassEvent[]>(() => [
    ...materials.map((data) => ({
      type: "material" as const,
      id: data.id,
      date: data.created_at,
      data,
    })),
    ...tasks.map((data) => ({
      type: "task" as const,
      id: data.id,
      date: data.created_at,
      data,
    })),
    ...exams.map((data) => ({
      type: "exam" as const,
      id: data.id,
      date: data.created_at,
      data,
    })),
  ].sort((left, right) => {
    const leftTime = new Date(left.date).getTime();
    const rightTime = new Date(right.date).getTime();
    return (Number.isNaN(leftTime) ? 0 : leftTime) -
      (Number.isNaN(rightTime) ? 0 : rightTime);
  }), [exams, materials, tasks]);

  async function downloadMaterial(material: UploadMateri) {
    if (!material.file) return;
    setError("");
    try {
      await saveDownload(
        `/uploads/${material.id}/download`,
        material.file.split("/").pop() || `materi-${material.id}`,
      );
    } catch (downloadError) {
      setError(errorMessage(downloadError));
    }
  }

  async function downloadTask(task: Tugas) {
    setError("");
    try {
      await saveDownload(`/tugas/${task.id}/download`, `tugas-${task.id}`);
    } catch (downloadError) {
      setError(errorMessage(downloadError));
    }
  }

  async function downloadSubmission(submission: Pengumpulan) {
    setError("");
    try {
      await saveDownload(
        `/pengumpulan/${submission.id}/download`,
        `pengumpulan-${submission.id}`,
      );
    } catch (downloadError) {
      setError(errorMessage(downloadError));
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <LoadingSkeleton className="space-y-5" label="Memuat ruang kelas">
          <SkeletonBlock className="h-5 w-40" />
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex flex-1 gap-4">
                <SkeletonBlock className="size-12 shrink-0 rounded-xl" />
                <div className="flex-1">
                  <SkeletonBlock className="h-4 w-28" />
                  <SkeletonBlock className="mt-3 h-7 w-2/3" />
                  <SkeletonBlock className="mt-3 h-4 w-36" />
                  <SkeletonBlock className="mt-3 h-4 w-full" />
                  <SkeletonBlock className="mt-2 h-4 w-4/5" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:min-w-64">
                <SkeletonBlock className="h-16 rounded-lg" />
                <SkeletonBlock className="h-16 rounded-lg" />
                <SkeletonBlock className="h-16 rounded-lg" />
              </div>
            </div>
          </section>
          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <SkeletonBlock className="h-5 w-44" />
              <SkeletonBlock className="mt-2 h-4 w-64" />
            </div>
            <div className="space-y-4 p-5">
              {[0, 1].map((item) => (
                <div className="rounded-xl border border-slate-200 p-5" key={item}>
                  <SkeletonBlock className="h-4 w-24" />
                  <SkeletonBlock className="mt-3 h-6 w-2/3" />
                  <SkeletonBlock className="mt-3 h-4 w-full" />
                  <SkeletonBlock className="mt-2 h-4 w-4/5" />
                  <SkeletonBlock className="mt-4 h-10 w-36 rounded-full" />
                </div>
              ))}
            </div>
          </section>
        </LoadingSkeleton>
      </div>
    );
  }

  if (!kelas) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error || "Kelas tidak ditemukan atau kamu tidak memiliki akses."}
        </p>
        <div className="flex gap-2">
          <Button onClick={() => void loadClass()} size="small" variant="secondary">Coba lagi</Button>
          <BackButton onClick={() => router.push("/siswa/kelas")}>Kembali ke kelas</BackButton>
        </div>
      </div>
    );
  }

  function taskStatus(task: Tugas) {
    const submission = submissions[task.id];
    if (submission) {
      if (submission.nilai !== null) return submission.terlambat ? "Dinilai · terlambat dikumpulkan" : "Sudah dinilai";
      return submission.terlambat ? "Terkumpul terlambat" : "Sudah dikumpulkan";
    }
    if (task.tenggat && new Date(task.tenggat).getTime() < Date.now()) {
      return "Tenggat lewat";
    }
    return "Belum dikumpulkan";
  }

  function taskStatusClass(task: Tugas) {
    const status = taskStatus(task);
    if (status === "Sudah dinilai" || status === "Sudah dikumpulkan") {
      return "bg-emerald-50 text-emerald-800";
    }
    if (status === "Dinilai · terlambat dikumpulkan") {
      return "bg-amber-50 text-amber-800";
    }
    if (status === "Terkumpul terlambat" || status === "Tenggat lewat") {
      return "bg-red-50 text-red-800";
    }
    return "bg-slate-200 text-slate-700";
  }

  function examStatus(exam: Ujian) {
    if (hiddenExamResults[exam.id]) return "Selesai · nilai disembunyikan";
    const result = examResults[exam.id];
    if (result?.status === "selesai") return "Selesai";
    if (result?.status === "menunggu_penilaian") return "Menunggu penilaian";

    const now = Date.now();
    const start = parseLocalDateTime(exam.waktu_mulai);
    const examEnd = parseLocalDateTime(exam.waktu_selesai);
    if (result?.status === "berlangsung") {
      const attemptStart = parseLocalDateTime(result.mulai_at);
      const durationEnd = attemptStart && exam.durasi_menit
        ? new Date(attemptStart.getTime() + exam.durasi_menit * 60_000)
        : null;
      const deadline = examEnd && durationEnd
        ? new Date(Math.min(examEnd.getTime(), durationEnd.getTime()))
        : examEnd ?? durationEnd;
      return deadline && deadline.getTime() < now ? "Waktu habis" : "Sedang dikerjakan";
    }
    if (examEnd && examEnd.getTime() < now) return "Terlewat";
    if (start && start.getTime() > now) return "Akan datang";
    return "Belum dikerjakan";
  }

  function examStatusClass(status: string) {
    if (status === "Selesai" || status.startsWith("Selesai ·")) {
      return "bg-emerald-50 text-emerald-800";
    }
    if (status === "Menunggu penilaian") return "bg-amber-50 text-amber-800";
    if (status === "Sedang dikerjakan") return "bg-blue-50 text-blue-800";
    if (status === "Terlewat" || status === "Waktu habis") {
      return "bg-red-50 text-red-800";
    }
    return "bg-slate-100 text-slate-700";
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <BackLink href="/siswa/kelas">Semua kelas</BackLink>

      <Card className="border-teal-100" aria-label={`Kelas ${kelas.nama}`}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-800">
              <GraduationCap aria-hidden="true" className="size-6" />
            </span>
            <div>
              <p className="text-sm font-semibold text-teal-800">Ruang kelas</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">{kelas.nama}</h1>
              <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                <ProfileAvatar name={kelas.guru?.nama} profilePicture={kelas.guru?.profile_picture} size="xs" userId={kelas.guru?.id} />
                {kelas.guru?.nama ?? "Guru"}
              </p>
              {kelas.deskripsi && (
                <p className="mt-3 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-slate-600">
                  {kelas.deskripsi}
                </p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:min-w-64">
            <Link className="rounded-lg bg-slate-50 p-3 text-center transition hover:bg-teal-50" href="/siswa/materi"><p className="text-lg font-bold text-slate-900">{materials.length}</p><p className="text-xs text-slate-500">Materi</p></Link>
            <Link className="rounded-lg bg-slate-50 p-3 text-center transition hover:bg-teal-50" href="/siswa/tugas"><p className="text-lg font-bold text-slate-900">{tasks.length}</p><p className="text-xs text-slate-500">Tugas</p></Link>
            <Link className="rounded-lg bg-slate-50 p-3 text-center transition hover:bg-teal-50" href="/siswa/ujian"><p className="text-lg font-bold text-slate-900">{exams.length}</p><p className="text-xs text-slate-500">Ujian</p></Link>
          </div>
        </div>
      </Card>

      {error && (
        <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      <Card
        description="Materi, tugas, dan ujian disusun berdasarkan waktu ditambahkan, dari yang paling lama."
        title="Alur pembelajaran"
      >
        {timeline.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center">
            <BookOpen aria-hidden="true" className="mx-auto size-8 text-slate-400" />
            <p className="mt-3 font-medium text-slate-700">Belum ada aktivitas kelas</p>
            <p className="mt-1 text-sm text-slate-500">Materi, tugas, dan ujian akan muncul di sini saat Guru menambahkannya.</p>
          </div>
        ) : (
          <ol className="relative space-y-4 before:absolute before:bottom-5 before:left-[19px] before:top-5 before:w-px before:bg-slate-200">
            {timeline.map((item) => {
              const isMaterial = item.type === "material";
              const isTask = item.type === "task";
              const label = isMaterial ? "Materi" : isTask ? "Tugas" : "Ujian";
              const Icon = isMaterial ? FileText : isTask ? ClipboardList : FileQuestion;
              const title = item.data.judul;
              const description = item.data.text;
              const submittedTask = isTask ? submissions[item.id] : null;
              const detailHref = isMaterial
                ? `/siswa/materi/${item.data.id}`
                : isTask
                  ? `/siswa/tugas/${item.data.id}`
                  : `/siswa/ujian/${item.data.id}`;
              return (
                <li className="relative pl-12" key={`${item.type}-${item.id}`}>
                  <span className="absolute left-0 top-4 z-10 grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-teal-800">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wide text-teal-800">{label}</span>
                        <h2 className="mt-1 text-lg font-bold text-slate-900">
                          <Link className="hover:text-teal-800 hover:underline" href={detailHref}>
                            {title}
                          </Link>
                        </h2>
                      </div>
                      <time className="flex items-center gap-1.5 text-xs text-slate-500" dateTime={item.date}>
                        <CalendarClock aria-hidden="true" className="size-4" />
                        {formatDate(item.date)}
                      </time>
                    </div>
                    {description && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{description}</p>}
                    {isMaterial && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                        <div className="flex flex-wrap gap-2">
                          {item.data.file && (
                            <>
                              <FilePreview fallbackName={item.data.file.split("/").pop()} name={item.data.file.split("/").pop() || item.data.judul} url={`/uploads/${item.data.id}/download`} />
                              <Button onClick={() => void downloadMaterial(item.data)} size="small" variant="secondary">
                                <Download aria-hidden="true" className="size-4" />Unduh materi
                              </Button>
                            </>
                          )}
                        </div>
                        <Link className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-base font-medium text-slate-800 transition hover:bg-slate-50" href={detailHref}>
                          Buka materi
                        </Link>
                      </div>
                    )}
                    {isTask && (
                      <div className="mt-5 space-y-4">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="rounded-lg bg-slate-50 p-3">
                            <p className="text-xs font-medium text-slate-500">Tenggat</p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">{formatDate(item.data.tenggat)}</p>
                          </div>
                          <div className="rounded-lg bg-slate-50 p-3">
                            <p className="text-xs font-medium text-slate-500">Nilai maksimal</p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">{item.data.nilai_maks} poin</p>
                          </div>
                          <div className="rounded-lg bg-slate-50 p-3">
                            <p className="text-xs font-medium text-slate-500">Status pengumpulan</p>
                            <span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${taskStatusClass(item.data)}`}>
                              {taskStatus(item.data)}
                            </span>
                          </div>
                        </div>
                        {(item.data.file || submittedTask?.file) && (
                          <div className="flex flex-wrap gap-2">
                            {item.data.file && (
                              <><FilePreview fallbackName={`tugas-${item.data.id}`} name={`Lampiran tugas · ${item.data.judul}`} url={`/tugas/${item.data.id}/download`} /><Button onClick={() => void downloadTask(item.data)} size="small" variant="quiet">
                                <Download aria-hidden="true" className="size-4" />Lampiran tugas
                              </Button></>
                            )}
                            {submittedTask?.file && (
                              <><FilePreview fallbackName={`pengumpulan-${submittedTask.id}`} name="File jawaban saya" url={`/pengumpulan/${submittedTask.id}/download`} /><Button onClick={() => void downloadSubmission(submittedTask)} size="small" variant="quiet">
                                <Download aria-hidden="true" className="size-4" />Jawaban saya
                              </Button></>
                            )}
                          </div>
                        )}
                        {submittedTask?.nilai !== null && submittedTask && (
                          <p className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-3 text-sm font-semibold text-emerald-900">
                            Nilai: {submittedTask.nilai}/{item.data.nilai_maks}
                          </p>
                        )}
                        {submittedTask?.catatan && (
                          <div className="rounded-lg border border-slate-200 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Catatan Guru</p>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{submittedTask.catatan}</p>
                          </div>
                        )}
                        <div className="flex flex-wrap justify-end border-t border-slate-100 pt-4">
                          <Link className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-blue-700 px-4 text-base font-medium text-white hover:bg-blue-800" href={`/siswa/tugas/${item.data.id}`}>
                            <Send aria-hidden="true" className="size-4" />
                            {submittedTask ? "Kirim ulang tugas" : "Kumpulkan tugas"}
                          </Link>
                        </div>
                      </div>
                    )}
                    {item.type === "exam" && (
                      <div className="mt-5 space-y-4">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="rounded-lg bg-slate-50 p-3">
                            <p className="text-xs font-medium text-slate-500">Jadwal</p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">{formatExamDate(item.data.waktu_mulai)}</p>
                          </div>
                          <div className="rounded-lg bg-slate-50 p-3">
                            <p className="text-xs font-medium text-slate-500">Durasi</p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">{item.data.durasi_menit ? `${item.data.durasi_menit} menit` : "Tanpa batas waktu"}</p>
                          </div>
                          <div className="rounded-lg bg-slate-50 p-3">
                            <p className="text-xs font-medium text-slate-500">Status ujian</p>
                            <span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${examStatusClass(examStatus(item.data))}`}>
                              {examStatus(item.data)}
                            </span>
                          </div>
                        </div>
                        {examResults[item.data.id] && examResults[item.data.id]?.status !== "menunggu_penilaian" && (
                          <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Nilai ujian</p>
                            <p className="mt-1 text-sm font-bold text-emerald-900">
                              {examResults[item.data.id]?.skor}/{examResults[item.data.id]?.skor_maks}
                            </p>
                          </div>
                        )}
                        {hiddenExamResults[item.data.id] && (
                          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                            Nilai belum ditampilkan oleh Guru.
                          </p>
                        )}
                        <div className="flex justify-end border-t border-slate-100 pt-4">
                          <Link className="inline-flex min-h-10 items-center rounded-full bg-blue-700 px-4 text-base font-medium text-white hover:bg-blue-800" href={`/siswa/ujian/${item.data.id}`}>
                            {examResults[item.data.id]?.status === "berlangsung" ? "Lanjutkan ujian" : examResults[item.data.id] ? "Lihat hasil" : "Buka ujian"}
                          </Link>
                        </div>
                      </div>
                    )}
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

    </div>
  );
}
