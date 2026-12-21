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
  UsersRound,
} from "lucide-react";
import { apiRequest, saveDownload } from "@/lib/api";
import type {
  ApiItem,
  ApiList,
  Kelas,
  Pengumpulan,
  Tugas,
  Ujian,
  UploadMateri,
  UserRecord,
} from "@/lib/lms";
import { formatDate, formatExamDate } from "@/lib/lms";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { LoadingSkeleton, SkeletonBlock } from "@/components/ui/Skeleton";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import AddStudentToClass from "@/components/classes/AddStudentToClass";
import ProfileAvatar from "@/components/auth/ProfileAvatar";
import { FilePreview } from "@/components/ui/FileUploadField";
import { BackButton, BackLink } from "@/components/ui/BackLink";

type StudentMember = Pick<UserRecord, "id" | "nama" | "email" | "nis" | "profile_picture">;
type ClassEvent =
  | { type: "material"; id: number; date: string; data: UploadMateri }
  | { type: "task"; id: number; date: string; data: Tugas }
  | { type: "exam"; id: number; date: string; data: Ujian };

export default function TeacherClassPage({ classId }: { classId: number }) {
  const router = useRouter();
  const [kelas, setKelas] = useState<Kelas | null>(null);
  const [members, setMembers] = useState<StudentMember[]>([]);
  const [materials, setMaterials] = useState<UploadMateri[]>([]);
  const [tasks, setTasks] = useState<Tugas[]>([]);
  const [exams, setExams] = useState<Ujian[]>([]);
  const [submissions, setSubmissions] = useState<Record<number, Pengumpulan[]>>({});
  const [loadingSubmissions, setLoadingSubmissions] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedTask, setSelectedTask] = useState<Tugas | null>(null);
  const [working, setWorking] = useState(false);
  const [grades, setGrades] = useState<Record<number, { nilai: string; catatan: string }>>({});

  const loadClass = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [classResponse, memberResponse, materialResponse, taskResponse, examResponse] =
        await Promise.all([
          apiRequest<ApiItem<Kelas>>(`/kelas/${classId}`),
          apiRequest<ApiList<StudentMember>>(`/kelas/${classId}/anggota`),
          apiRequest<ApiList<UploadMateri>>(`/kelas/${classId}/uploads`),
          apiRequest<ApiList<Tugas>>(`/kelas/${classId}/tugas`),
          apiRequest<ApiList<Ujian>>(`/kelas/${classId}/ujian`),
        ]);
      setKelas(classResponse.data);
      setMembers(memberResponse.data);
      setMaterials(materialResponse.data);
      setTasks(taskResponse.data);
      setExams(examResponse.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Konten kelas gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    void loadClass();
  }, [loadClass]);

  const timeline = useMemo<ClassEvent[]>(() => [
    ...materials.map((data) => ({ type: "material" as const, id: data.id, date: data.created_at, data })),
    ...tasks.map((data) => ({ type: "task" as const, id: data.id, date: data.created_at, data })),
    ...exams.map((data) => ({ type: "exam" as const, id: data.id, date: data.created_at, data })),
  ].sort((left, right) => {
    const first = new Date(left.date).getTime();
    const second = new Date(right.date).getTime();
    return (Number.isNaN(first) ? 0 : first) - (Number.isNaN(second) ? 0 : second);
  }), [exams, materials, tasks]);

  const pendingCount = tasks.reduce(
    (total, task) => total + (task.pending_submission_count ?? 0),
    0,
  );

  async function openSubmissions(task: Tugas) {
    setSelectedTask(task);
    setError("");
    if (submissions[task.id]) return;

    setLoadingSubmissions(task.id);
    try {
      const response = await apiRequest<ApiList<Pengumpulan>>(`/tugas/${task.id}/submissions`);
      setSubmissions((current) => ({ ...current, [task.id]: response.data }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Pengumpulan gagal dimuat.");
    } finally {
      setLoadingSubmissions(null);
    }
  }

  async function downloadMaterial(material: UploadMateri) {
    if (!material.file) return;
    setError("");
    try {
      await saveDownload(
        `/uploads/${material.id}/download`,
        material.file.split("/").pop() || `materi-${material.id}`,
      );
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Materi gagal diunduh.");
    }
  }

  async function downloadTask(task: Tugas) {
    setError("");
    try {
      await saveDownload(`/tugas/${task.id}/download`, `tugas-${task.id}`);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Lampiran tugas gagal diunduh.");
    }
  }

  async function gradeSubmission(submission: Pengumpulan) {
    if (!selectedTask || working) return;
    const value = grades[submission.id] ?? {
      nilai: submission.nilai === null ? "" : String(submission.nilai),
      catatan: submission.catatan ?? "",
    };
    const score = Number(value.nilai);
    if (!value.nilai || !Number.isFinite(score) || score < 0 || score > selectedTask.nilai_maks) {
      setError(`Masukkan nilai antara 0 dan ${selectedTask.nilai_maks}.`);
      return;
    }
    setWorking(true);
    setError("");
    try {
      const response = await apiRequest<ApiItem<Pengumpulan>>(
        `/tugas/${selectedTask.id}/submissions/${submission.id}/grade`,
        { method: "PUT", body: { nilai: score, catatan: value.catatan.trim() || null } },
      );
      setSubmissions((current) => ({
        ...current,
        [selectedTask.id]: (current[selectedTask.id] ?? []).map((item) =>
          item.id === response.data.id ? response.data : item,
        ),
      }));
      if (submission.nilai === null && response.data.nilai !== null) {
        setTasks((current) => current.map((task) => task.id === selectedTask.id
          ? { ...task, pending_submission_count: Math.max(0, (task.pending_submission_count ?? 0) - 1) }
          : task));
      }
      setNotice("Nilai pengumpulan berhasil disimpan.");
    } catch (gradeError) {
      setError(gradeError instanceof Error ? gradeError.message : "Nilai gagal disimpan.");
    } finally {
      setWorking(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <LoadingSkeleton className="space-y-5" label="Memuat ruang kelas">
          <SkeletonBlock className="h-5 w-44" />
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex flex-1 gap-4">
                <SkeletonBlock className="size-12 shrink-0 rounded-xl" />
                <div className="flex-1">
                  <SkeletonBlock className="h-4 w-32" />
                  <SkeletonBlock className="mt-3 h-7 w-2/3" />
                  <SkeletonBlock className="mt-3 h-4 w-full" />
                  <SkeletonBlock className="mt-2 h-4 w-4/5" />
                  <SkeletonBlock className="mt-4 h-3 w-40" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:min-w-64">
                <SkeletonBlock className="h-16 rounded-lg" />
                <SkeletonBlock className="h-16 rounded-lg" />
                <SkeletonBlock className="h-16 rounded-lg" />
                <SkeletonBlock className="h-16 rounded-lg" />
              </div>
            </div>
            <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
              <SkeletonBlock className="h-10 w-32 rounded-full" />
              <SkeletonBlock className="h-10 w-28 rounded-full" />
              <SkeletonBlock className="h-10 w-28 rounded-full" />
            </div>
          </section>
          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4"><SkeletonBlock className="h-5 w-32" /><SkeletonBlock className="mt-2 h-4 w-64" /></div>
            <div className="space-y-4 p-5">
              {[0, 1].map((item) => <div className="rounded-xl border border-slate-200 p-5" key={item}><SkeletonBlock className="h-4 w-24" /><SkeletonBlock className="mt-3 h-6 w-2/3" /><SkeletonBlock className="mt-3 h-4 w-full" /><SkeletonBlock className="mt-4 h-10 w-36 rounded-full" /></div>)}
            </div>
          </section>
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <SkeletonBlock className="h-5 w-40" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((item) => <SkeletonBlock className="h-16 rounded-lg" key={item} />)}</div>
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
          <BackButton onClick={() => router.push("/guru/kelas")}>Kembali ke kelas</BackButton>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <BackLink href="/guru/kelas">Semua kelas</BackLink>
      <Card className="border-teal-100" aria-label={`Kelas ${kelas.nama}`}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-800"><GraduationCap aria-hidden="true" className="size-6" /></span>
            <div>
              <p className="text-sm font-semibold text-teal-800">Ruang kelas · Guru</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">{kelas.nama}</h1>
              <p className="mt-2 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-slate-600">{kelas.deskripsi || "Tambahkan deskripsi kelas untuk memberi konteks kepada siswa."}</p>
              <p className="mt-3 text-xs text-slate-500">Kode kelas: <span className="font-mono font-bold tracking-wider text-slate-700">{kelas.kode}</span></p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:min-w-64">
            <div className="rounded-lg bg-slate-50 p-3 text-center"><p className="text-lg font-bold text-slate-900">{members.length}</p><p className="text-xs text-slate-500">Siswa</p></div>
            <Link className="rounded-lg bg-amber-50 p-3 text-center transition hover:bg-amber-100" href="/guru/tugas"><p className="text-lg font-bold text-amber-800">{pendingCount}</p><p className="text-xs text-slate-600">Perlu dinilai</p></Link>
            <Link className="rounded-lg bg-slate-50 p-3 text-center transition hover:bg-teal-50" href="/guru/materi"><p className="text-lg font-bold text-slate-900">{materials.length}</p><p className="text-xs text-slate-500">Materi</p></Link>
            <div className="rounded-lg bg-slate-50 p-3 text-center"><p className="text-lg font-bold text-slate-900">{tasks.length + exams.length}</p><p className="text-xs text-slate-500">Aktivitas</p></div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <Link className="inline-flex min-h-10 items-center rounded-full border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50" href="/guru/materi">Kelola materi</Link>
          <Link className="inline-flex min-h-10 items-center rounded-full border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50" href="/guru/tugas">Kelola tugas</Link>
          <Link className="inline-flex min-h-10 items-center rounded-full border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50" href="/guru/ujian">Kelola ujian</Link>
        </div>
      </Card>

      {error && <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      {notice && <p aria-live="polite" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{notice}</p>}

      <Card description="Materi, tugas, dan ujian diurutkan dari yang paling lama ditambahkan." title="Alur kelas">
        {timeline.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center">
            <BookOpen aria-hidden="true" className="mx-auto size-8 text-slate-400" />
            <p className="mt-3 font-medium text-slate-700">Belum ada aktivitas kelas</p>
            <p className="mt-1 text-sm text-slate-500">Materi, tugas, dan ujian yang dibuat akan muncul di sini.</p>
          </div>
        ) : (
          <ol className="relative space-y-4 before:absolute before:bottom-5 before:left-[19px] before:top-5 before:w-px before:bg-slate-200">
            {timeline.map((item) => {
              const isMaterial = item.type === "material";
              const isTask = item.type === "task";
              const Icon = isMaterial ? FileText : isTask ? ClipboardList : FileQuestion;
              const label = isMaterial ? "Materi" : isTask ? "Tugas" : "Ujian";
              const submissionCount = isTask ? item.data.pengumpulan_count ?? 0 : 0;
              const notGraded = isTask ? item.data.pending_submission_count ?? 0 : 0;
              const detailHref = isMaterial
                ? `/guru/materi/${item.data.id}`
                : isTask
                  ? `/guru/tugas/${item.data.id}`
                  : `/guru/ujian/${item.data.id}`;
              return (
                <li className="relative pl-12" key={`${item.type}-${item.id}`}>
                  <span className="absolute left-0 top-4 z-10 grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-teal-800"><Icon aria-hidden="true" className="size-5" /></span>
                  <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div><span className="text-xs font-bold uppercase tracking-wide text-teal-800">{label}</span><h2 className="mt-1 text-lg font-bold text-slate-900"><Link className="hover:text-teal-800 hover:underline" href={detailHref}>{item.data.judul}</Link></h2></div>
                      <time className="flex items-center gap-1.5 text-xs text-slate-500" dateTime={item.date}><CalendarClock aria-hidden="true" className="size-4" />{formatDate(item.date)}</time>
                    </div>
                    {item.data.text && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.data.text}</p>}
                    {isMaterial && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                        <div className="flex flex-wrap gap-2">
                          {item.data.file && (
                            <>
                              <FilePreview fallbackName={item.data.file.split("/").pop()} name={item.data.file.split("/").pop() || item.data.judul} url={`/uploads/${item.data.id}/download`} />
                              <Button onClick={() => void downloadMaterial(item.data)} size="small" variant="secondary"><Download aria-hidden="true" className="size-4" />Unduh materi</Button>
                            </>
                          )}
                        </div>
                        <Link className="inline-flex min-h-10 items-center rounded-full border border-slate-300 bg-white px-4 text-base font-medium text-slate-700 hover:bg-slate-50" href={detailHref}>Buka materi</Link>
                      </div>
                    )}
                    {isTask && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                          <span>Tenggat: {formatDate(item.data.tenggat)}</span>
                          <span>Nilai maksimal: {item.data.nilai_maks}</span>
                          <span>{submissionCount} pengumpulan</span>
                          <span className={notGraded ? "font-semibold text-amber-800" : "text-emerald-800"}>{notGraded} perlu dinilai</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {item.data.file && <><FilePreview fallbackName={`tugas-${item.data.id}`} name={`Lampiran tugas · ${item.data.judul}`} url={`/tugas/${item.data.id}/download`} /><Button onClick={() => void downloadTask(item.data)} size="small" variant="quiet"><Download aria-hidden="true" className="size-4" />Lampiran</Button></>}
                          <Button disabled={loadingSubmissions !== null} onClick={() => void openSubmissions(item.data)} size="small" variant="secondary">Lihat pengumpulan</Button>
                          <Link className="inline-flex min-h-10 items-center rounded-full border border-slate-300 bg-white px-4 text-base font-medium text-slate-700 hover:bg-slate-50" href={detailHref}>Buka tugas</Link>
                        </div>
                      </div>
                    )}
                    {item.type === "exam" && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <p className="text-sm text-slate-600">{formatExamDate(item.data.waktu_mulai)}{item.data.durasi_menit ? ` · ${item.data.durasi_menit} menit` : ""}</p>
                        <Link className="inline-flex min-h-10 items-center rounded-full border border-slate-300 px-4 text-base font-medium text-slate-700 hover:bg-slate-50" href={`/guru/ujian/${item.data.id}`}>Lihat hasil ujian</Link>
                      </div>
                    )}
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      <Card
        headerAction={<AddStudentToClass classId={classId} onAdded={(student) => setMembers((current) => [...current, student].sort((left, right) => left.nama.localeCompare(right.nama)))} />}
        title={`Siswa di kelas (${members.length})`}
      >
        {members.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((member) => (
              <li className="flex items-center gap-3 rounded-lg border border-slate-200 p-3" key={member.id}>
                <ProfileAvatar name={member.nama} profilePicture={member.profile_picture} size="md" userId={member.id} />
                <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-900">{member.nama}</span><span className="block truncate text-xs text-slate-500">{member.nis || member.email}</span></span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 px-5 py-8 text-center">
            <UsersRound aria-hidden="true" className="mx-auto size-7 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-700">Belum ada siswa yang bergabung</p>
            <p className="mt-1 text-xs text-slate-500">Bagikan kode kelas agar siswa dapat bergabung.</p>
          </div>
        )}
      </Card>

      <Modal
        description={selectedTask ? `${selectedTask.judul} · Tenggat ${formatDate(selectedTask.tenggat)}` : "Daftar pengumpulan tugas."}
        footer={<Button onClick={() => setSelectedTask(null)} variant="secondary">Tutup</Button>}
        isOpen={Boolean(selectedTask)}
        onClose={() => { if (!working) setSelectedTask(null); }}
        size="xl"
        title="Pengumpulan siswa"
      >
        {selectedTask && loadingSubmissions === selectedTask.id ? (
          <LoadingSkeleton className="space-y-3" label="Memuat pengumpulan siswa">
            {Array.from({ length: 3 }, (_, index) => (
              <div className="rounded-lg border border-slate-200 p-4" key={index}>
                <SkeletonBlock className="h-4 w-1/3" />
                <SkeletonBlock className="mt-3 h-3 w-2/3" />
                <SkeletonBlock className="mt-5 h-12 w-full rounded-lg" />
              </div>
            ))}
          </LoadingSkeleton>
        ) : selectedTask && (
          <div className="space-y-3">
            {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
            {submissions[selectedTask.id]?.length === 0 ? (
              <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Belum ada pengumpulan untuk tugas ini.</p>
            ) : (submissions[selectedTask.id] ?? []).map((submission) => {
              const value = grades[submission.id] ?? {
                nilai: submission.nilai === null ? "" : String(submission.nilai),
                catatan: submission.catatan ?? "",
              };
              return (
                <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={submission.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><h3 className="font-semibold text-slate-900">{submission.siswa?.nama ?? `Siswa #${submission.user_id}`}</h3><p className="text-xs text-slate-500">{formatDate(submission.submitted_at)}{submission.terlambat ? " · Terlambat" : ""}</p></div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${submission.nilai === null ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>{submission.nilai === null ? "Perlu dinilai" : `Nilai ${submission.nilai}/${selectedTask.nilai_maks}`}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{submission.jawaban || "Tidak ada jawaban teks."}</p>
                  {submission.file && <div className="mt-2 flex flex-wrap gap-2"><FilePreview fallbackName={`pengumpulan-${submission.id}`} name={`Jawaban · ${submission.siswa?.nama ?? 'siswa'}`} url={`/pengumpulan/${submission.id}/download`} /><Button onClick={async () => {
                    try { await saveDownload(`/pengumpulan/${submission.id}/download`, `pengumpulan-${submission.id}`); }
                    catch (downloadError) { setError(downloadError instanceof Error ? downloadError.message : "File pengumpulan gagal diunduh."); }
                  }} size="small" variant="quiet"><Download aria-hidden="true" className="size-4" />Unduh jawaban</Button></div>}
                  <div className="mt-4 grid gap-3 sm:grid-cols-[9rem_1fr_auto]">
                    <Input id={`class-grade-${submission.id}`} label={`Nilai (maks. ${selectedTask.nilai_maks})`} max={selectedTask.nilai_maks} min={0} onChange={(event) => setGrades((current) => ({ ...current, [submission.id]: { ...value, nilai: event.target.value } }))} type="number" value={value.nilai} />
                    <Input id={`class-feedback-${submission.id}`} label="Catatan" onChange={(event) => setGrades((current) => ({ ...current, [submission.id]: { ...value, catatan: event.target.value } }))} value={value.catatan} />
                    <Button className="self-end" disabled={working || !value.nilai} onClick={() => void gradeSubmission(submission)} size="small">{working ? "Menyimpan…" : "Simpan nilai"}</Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}
