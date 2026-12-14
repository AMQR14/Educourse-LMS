"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Download,
  FileQuestion,
  FileText,
  GraduationCap,
  Send,
  UserRound,
} from "lucide-react";
import { ApiError, apiRequest, saveDownload } from "@/lib/api";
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
import Modal from "@/components/ui/Modal";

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
  const [selectedTask, setSelectedTask] = useState<Tugas | null>(null);
  const [answer, setAnswer] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");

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
      const taskSubmissions = await Promise.all(
        taskResponse.data.map(async (task) => {
          const response = await apiRequest<ApiItem<Pengumpulan | null>>(
            `/tugas/${task.id}/submission`,
          );
          return [task.id, response.data] as const;
        }),
      );
      const examAttempts = await Promise.all(
        examResponse.data.map(async (exam) => {
          try {
            const response = await apiRequest<ApiItem<HasilUjian | null>>(
              `/ujian/${exam.id}/hasil-saya`,
            );
            return { id: exam.id, result: response.data, hidden: false };
          } catch (requestError) {
            if (requestError instanceof ApiError && requestError.status === 403) {
              return { id: exam.id, result: null, hidden: true };
            }
            throw requestError;
          }
        }),
      );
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

  async function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTask || working) return;
    if (!answer.trim() && !file) {
      setError("Isi jawaban atau pilih file pengumpulan.");
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      setError("Ukuran file pengumpulan maksimal 10 MB.");
      return;
    }

    setWorking(true);
    setError("");
    try {
      const body = new FormData();
      if (answer.trim()) body.set("jawaban", answer.trim());
      if (file) body.set("file", file);
      const response = await apiRequest<ApiItem<Pengumpulan>>(
        `/tugas/${selectedTask.id}/submit`,
        { method: "POST", body },
      );
      setSubmissions((current) => ({
        ...current,
        [selectedTask.id]: response.data,
      }));
      setNotice(response.message ?? "Pengumpulan berhasil dikirim.");
      setAnswer("");
      setFile(null);
      setSelectedTask(null);
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setWorking(false);
    }
  }

  async function downloadMaterial(material: UploadMateri) {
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
      <div className="mx-auto max-w-5xl">
        <Card title="Memuat kelas">
          <p className="py-4 text-sm text-slate-500">Memuat materi, tugas, dan ujian…</p>
        </Card>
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
          <Button onClick={() => router.push("/siswa/kelas")} size="small" variant="quiet">Kembali ke kelas</Button>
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
      <Link
        className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:underline"
        href="/siswa/kelas"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Semua kelas
      </Link>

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
                <UserRound aria-hidden="true" className="size-4" />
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
            <div className="rounded-lg bg-slate-50 p-3 text-center"><p className="text-lg font-bold text-slate-900">{materials.length}</p><p className="text-xs text-slate-500">Materi</p></div>
            <div className="rounded-lg bg-slate-50 p-3 text-center"><p className="text-lg font-bold text-slate-900">{tasks.length}</p><p className="text-xs text-slate-500">Tugas</p></div>
            <div className="rounded-lg bg-slate-50 p-3 text-center"><p className="text-lg font-bold text-slate-900">{exams.length}</p><p className="text-xs text-slate-500">Ujian</p></div>
          </div>
        </div>
      </Card>

      {error && (
        <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p aria-live="polite" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">
          {notice}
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
              return (
                <li className="relative pl-12" key={`${item.type}-${item.id}`}>
                  <span className="absolute left-0 top-4 z-10 grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-teal-800">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <article className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wide text-teal-800">{label}</span>
                        <h2 className="mt-1 text-lg font-bold text-slate-900">{title}</h2>
                      </div>
                      <time className="flex items-center gap-1.5 text-xs text-slate-500" dateTime={item.date}>
                        <CalendarClock aria-hidden="true" className="size-4" />
                        {formatDate(item.date)}
                      </time>
                    </div>
                    {description && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{description}</p>}
                    {isMaterial && (
                      <Button className="mt-4" onClick={() => void downloadMaterial(item.data)} size="small" variant="secondary">
                        <Download aria-hidden="true" className="size-4" />Unduh materi
                      </Button>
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
                              <Button onClick={() => void downloadTask(item.data)} size="small" variant="quiet">
                                <Download aria-hidden="true" className="size-4" />Lampiran tugas
                              </Button>
                            )}
                            {submittedTask?.file && (
                              <Button onClick={() => void downloadSubmission(submittedTask)} size="small" variant="quiet">
                                <Download aria-hidden="true" className="size-4" />Jawaban saya
                              </Button>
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
                          <Button
                            onClick={() => {
                              setSelectedTask(item.data);
                              setAnswer(submittedTask?.jawaban ?? "");
                              setFile(null);
                            }}
                            size="small"
                          >
                            <Send aria-hidden="true" className="size-4" />
                            {submittedTask ? "Kirim ulang tugas" : "Kumpulkan tugas"}
                          </Button>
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
                            <p className="mt-1 text-sm font-semibold text-slate-800">{item.data.durasi_menit ? `${item.data.durasi_menit} menit` : "Tidak ditentukan"}</p>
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
                          <Link className="inline-flex min-h-10 items-center rounded-full bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800" href={`/siswa/ujian/${item.data.id}`}>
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

      <Modal
        description={selectedTask?.judul ?? "Kirim jawaban atau file untuk tugas ini."}
        footer={
          <>
            <Button disabled={working} onClick={() => setSelectedTask(null)} variant="secondary">Batal</Button>
            <Button disabled={working} form="class-task-submit" type="submit">{working ? "Mengirim…" : "Kirim tugas"}</Button>
          </>
        }
        isOpen={Boolean(selectedTask)}
        onClose={() => { if (!working) setSelectedTask(null); }}
        title="Pengumpulan tugas"
      >
        {selectedTask && (
          <form className="space-y-4" id="class-task-submit" onSubmit={submitTask}>
            <label className="block text-sm font-medium text-slate-800" htmlFor="class-task-answer">
              Jawaban
              <textarea
                className="mt-1 block min-h-28 w-full rounded-md border border-slate-300 p-3"
                id="class-task-answer"
                onChange={(event) => setAnswer(event.target.value)}
                value={answer}
              />
            </label>
            <label className="block text-sm font-medium text-slate-800" htmlFor="class-task-file">
              File jawaban (opsional, maks. 10 MB)
              <input
                className="mt-1 block w-full text-sm"
                id="class-task-file"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                type="file"
              />
            </label>
            {selectedTask.file && (
              <Button onClick={() => void downloadTask(selectedTask)} size="small" variant="quiet">
                <Download aria-hidden="true" className="size-4" />Unduh lampiran tugas
              </Button>
            )}
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          </form>
        )}
      </Modal>
    </div>
  );
}
