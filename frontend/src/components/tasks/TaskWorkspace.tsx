"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, ClipboardList, Pencil, Trash2 } from "lucide-react";
import { ApiError, apiRequest, saveDownload } from "@/lib/api";
import type { ApiItem, ApiList, Kelas, Pengumpulan, Tugas } from "@/lib/lms";
import { formatDate } from "@/lib/lms";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useConfirm } from "@/components/ui/ConfirmDialogProvider";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import {
  CardGridSkeleton,
  LoadingSkeleton,
  SkeletonBlock,
} from "@/components/ui/Skeleton";
import FileUploadField, { FilePreview } from "@/components/ui/FileUploadField";
import SelectField from "@/components/ui/SelectField";
import DateTimePicker from "@/components/ui/DateTimePicker";

type TaskRow = Tugas & {
  namaKelas: string;
  status:
    | "Belum dikumpulkan"
    | "Terkumpul"
    | "Terkumpul terlambat"
    | "Dinilai"
    | "Dinilai · terlambat dikumpulkan"
    | "Aktif"
    | "Tenggat lewat";
};
type TaskForm = {
  judul: string;
  deskripsi: string;
  deadline: string;
  nilai_maks: string;
};

const emptyForm: TaskForm = {
  judul: "",
  deskripsi: "",
  deadline: "",
  nilai_maks: "100",
};

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) return error.message;
  return error instanceof Error ? error.message : "Permintaan tugas gagal.";
}

export default function TaskWorkspace({ role }: { role: "guru" | "siswa" }) {
  const router = useRouter();
  const confirm = useConfirm();
  const isTeacher = role === "guru";
  const [classes, setClasses] = useState<Kelas[]>([]);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<TaskRow | null>(null);
  const [taskDetail, setTaskDetail] = useState<Tugas | null>(null);
  const [submissions, setSubmissions] = useState<Pengumpulan[]>([]);
  const [mySubmission, setMySubmission] = useState<Pengumpulan | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [working, setWorking] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<TaskRow | null>(null);
  const [classId, setClassId] = useState("");
  const [form, setForm] = useState<TaskForm>(emptyForm);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [answer, setAnswer] = useState("");
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [gradeValues, setGradeValues] = useState<
    Record<number, { nilai: string; catatan: string }>
  >({});
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const classResponse = await apiRequest<ApiList<Kelas>>("/kelas");
      setClasses(classResponse.data);
      const resultLists = await Promise.all(
        classResponse.data.map(async (kelas) => {
          const response = await apiRequest<ApiList<Tugas>>(
            `/kelas/${kelas.id}/tugas`,
          );
          return response.data.map((tugas) => {
            let status: TaskRow["status"] =
              tugas.tenggat && new Date(tugas.tenggat).getTime() < Date.now()
                ? "Tenggat lewat"
                : "Aktif";
            if (!isTeacher) {
              const submission = tugas.pengumpulan?.[0] ?? null;
              status = submission
                ? submission.nilai !== null
                  ? submission.terlambat
                    ? "Dinilai · terlambat dikumpulkan"
                    : "Dinilai"
                  : submission.terlambat
                    ? "Terkumpul terlambat"
                    : "Terkumpul"
                : status === "Tenggat lewat"
                  ? "Tenggat lewat"
                  : "Belum dikumpulkan";
            }
            return { ...tugas, namaKelas: kelas.nama, status };
          });
        }),
      );
      setTasks(resultLists.flat());
      setClassId(
        (current) => current || classResponse.data[0]?.id.toString() || "",
      );
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [isTeacher]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    const taskId = Number(
      new URLSearchParams(window.location.search).get("task"),
    );
    if (isTeacher && Number.isInteger(taskId) && taskId > 0)
      router.replace(`/guru/tugas/${taskId}`);
  }, [isTeacher, router]);

  function openTask(row: TaskRow) {
    router.push(isTeacher ? `/guru/tugas/${row.id}` : `/siswa/tugas/${row.id}`);
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setClassId("");
    setAttachment(null);
    setError(null);
    setIsFormOpen(true);
  }

  function openEdit(task: TaskRow) {
    setEditing(task);
    setForm({
      judul: task.judul,
      deskripsi: task.text ?? "",
      deadline: task.tenggat?.slice(0, 10) ?? "",
      nilai_maks: String(task.nilai_maks),
    });
    setAttachment(null);
    setError(null);
    setIsFormOpen(true);
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    if (!editing && !classId) {
      setError("Pilih kelas terlebih dahulu.");
      return;
    }
    if (!form.deadline) {
      setError("Pilih tenggat tugas terlebih dahulu.");
      return;
    }
    if (attachment && attachment.size > 10 * 1024 * 1024) {
      setError("Ukuran lampiran maksimal 10 MB.");
      return;
    }
    setWorking(true);
    setError(null);
    try {
      const fields = {
        judul: form.judul.trim(),
        deskripsi: form.deskripsi.trim() || null,
        deadline: form.deadline,
        nilai_maks: Number(form.nilai_maks),
      };
      if (editing) {
        if (attachment) {
          const body = new FormData();
          Object.entries(fields).forEach(([key, value]) => {
            if (value !== null) body.set(key, String(value));
          });
          body.set("file", attachment);
          body.set("_method", "PUT");
          await apiRequest<ApiItem<Tugas>>(
            `/kelas/${editing.kelas_id}/tugas/${editing.id}`,
            { method: "POST", body },
          );
        } else {
          await apiRequest<ApiItem<Tugas>>(
            `/kelas/${editing.kelas_id}/tugas/${editing.id}`,
            { method: "PUT", body: fields },
          );
        }
        setNotice("Tugas berhasil diperbarui.");
      } else {
        const body = new FormData();
        Object.entries(fields).forEach(([key, value]) => {
          if (value !== null) body.set(key, String(value));
        });
        if (attachment) body.set("file", attachment);
        const response = await apiRequest<ApiItem<Tugas>>(
          `/kelas/${classId}/tugas`,
          { method: "POST", body },
        );
        setNotice(response.message ?? "Tugas berhasil dibuat.");
      }
      setIsFormOpen(false);
      await loadTasks();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setWorking(false);
    }
  }

  async function deleteTask(task: TaskRow) {
    if (
      !(await confirm({
        title: "Hapus tugas?",
        message: `Tugas “${task.judul}” akan dihapus.`,
        confirmLabel: "Hapus tugas",
        tone: "danger",
      }))
    )
      return;
    setError(null);
    try {
      const response = await apiRequest<{ message: string }>(
        `/kelas/${task.kelas_id}/tugas/${task.id}`,
        { method: "DELETE" },
      );
      setNotice(response.message);
      if (selected?.id === task.id) setSelected(null);
      if (selected?.id === task.id) setSelected(null);
      await loadTasks();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  async function submitWork(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || working) return;
    if (!answer.trim() && !submissionFile) {
      setError("Isi jawaban atau pilih file pengumpulan.");
      return;
    }
    if (submissionFile && submissionFile.size > 10 * 1024 * 1024) {
      setError("Ukuran file pengumpulan maksimal 10 MB.");
      return;
    }
    setWorking(true);
    setError(null);
    try {
      const body = new FormData();
      if (answer.trim()) body.set("jawaban", answer.trim());
      if (submissionFile) body.set("file", submissionFile);
      const response = await apiRequest<ApiItem<Pengumpulan>>(
        `/tugas/${selected.id}/submit`,
        { method: "POST", body },
      );
      setMySubmission(response.data);
      setNotice(response.message ?? "Pengumpulan berhasil dikirim.");
      setAnswer("");
      setSubmissionFile(null);
      const fileInput = document.getElementById(
        "submission-file",
      ) as HTMLInputElement | null;
      if (fileInput) fileInput.value = "";
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setWorking(false);
    }
  }

  async function gradeSubmission(submission: Pengumpulan) {
    if (!selected) return;
    const values = gradeValues[submission.id] ?? { nilai: "", catatan: "" };
    setWorking(true);
    setError(null);
    try {
      const result = await apiRequest<ApiItem<Pengumpulan>>(
        `/tugas/${selected.id}/submissions/${submission.id}/grade`,
        {
          method: "PUT",
          body: {
            nilai: Number(values.nilai),
            catatan: values.catatan || null,
          },
        },
      );
      setSubmissions((current) =>
        current.map((item) =>
          item.id === result.data.id ? result.data : item,
        ),
      );
      setNotice("Nilai pengumpulan berhasil disimpan.");
    } catch (gradeError) {
      setError(errorMessage(gradeError));
    } finally {
      setWorking(false);
    }
  }

  async function downloadTask(task: TaskRow) {
    setError(null);
    try {
      await saveDownload(`/tugas/${task.id}/download`, `tugas-${task.id}`);
    } catch (downloadError) {
      setError(errorMessage(downloadError));
    }
  }

  async function downloadSubmission(submission: Pengumpulan) {
    setError(null);
    try {
      await saveDownload(
        `/pengumpulan/${submission.id}/download`,
        `pengumpulan-${submission.id}`,
      );
    } catch (downloadError) {
      setError(errorMessage(downloadError));
    }
  }

  const filteredTasks = tasks.filter(
    (task) =>
      (!classFilter || task.kelas_id.toString() === classFilter) &&
      (!statusFilter || task.status === statusFilter),
  );

  return (
    <div className="space-y-5">
      {error && (
        <p
          aria-live="polite"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          aria-live="polite"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}
      <Card
        aria-label="Daftar tugas"
        description={
          isTeacher
            ? "Tugas dan pengumpulan untuk kelas yang Anda ampu."
            : "Tugas dari kelas yang Anda ikuti."
        }
        headerAction={
          isTeacher ? (
            <Button onClick={openCreate}>Buat tugas</Button>
          ) : undefined
        }
        title={isTeacher ? "Daftar tugas" : "Tugas dari kelas saya"}
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <label
            className="block text-sm font-medium text-slate-800"
            htmlFor="task-filter-class"
          >
            Filter kelas
            <SelectField
              className="mt-1.5"
              id="task-filter-class"
              onChange={setClassFilter}
              options={[
                { value: "", label: "Semua kelas" },
                ...classes.map((kelas) => ({
                  value: String(kelas.id),
                  label: kelas.nama,
                })),
              ]}
              value={classFilter}
            />
          </label>
          <label
            className="block text-sm font-medium text-slate-800"
            htmlFor="task-filter-status"
          >
            Filter status
            <SelectField
              className="mt-1.5"
              id="task-filter-status"
              onChange={setStatusFilter}
              options={[
                { value: "", label: "Semua status" },
                ...(isTeacher
                  ? ["Aktif", "Tenggat lewat"]
                  : [
                      "Belum dikumpulkan",
                      "Terkumpul",
                      "Terkumpul terlambat",
                      "Dinilai",
                      "Dinilai · terlambat dikumpulkan",
                    ]
                ).map((status) => ({ value: status, label: status })),
              ]}
              value={statusFilter}
            />
          </label>
        </div>
        {loading ? (
          <CardGridSkeleton
            count={3}
            label="Memuat tugas"
            cardClassName="flex min-h-56 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
          />
        ) : filteredTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center">
            <ClipboardList
              aria-hidden="true"
              className="mx-auto size-8 text-slate-400"
            />
            <p className="mt-3 font-medium text-slate-700">
              {tasks.length ? "Tidak ada tugas yang cocok" : "Belum ada tugas"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {tasks.length
                ? "Ubah filter untuk melihat tugas lainnya."
                : isTeacher
                  ? "Buat tugas pertama untuk kelas Anda."
                  : "Tugas dari Guru akan muncul di sini."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredTasks.map((task) => (
              <article
                className="flex min-h-56 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-200 hover:shadow-md"
                key={task.id}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-lg bg-amber-50 text-amber-700">
                    <ClipboardList aria-hidden="true" className="size-5" />
                  </span>
                  <span
                    className={`max-w-48 truncate rounded-full px-2.5 py-1 text-xs font-semibold ${task.status === "Dinilai" || task.status === "Terkumpul" ? "bg-emerald-50 text-emerald-800" : task.status === "Dinilai · terlambat dikumpulkan" ? "bg-amber-50 text-amber-800" : task.status === "Tenggat lewat" || task.status === "Terkumpul terlambat" ? "bg-red-50 text-red-800" : "bg-slate-100 text-slate-600"}`}
                  >
                    {task.status}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {task.judul}
                </h3>
                {isTeacher ? (
                  <p className="mt-1 text-xs font-semibold text-teal-700">
                    {task.namaKelas}
                  </p>
                ) : (
                  <Link
                    className="mt-1 inline-block text-xs font-semibold text-teal-800 hover:underline"
                    href={`/siswa/kelas/${task.kelas_id}`}
                  >
                    {task.namaKelas}
                  </Link>
                )}
                <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                  <CalendarClock aria-hidden="true" className="size-4" />
                  {formatDate(task.tenggat)}
                </p>
                <p className="mt-2 text-xs font-medium text-slate-500">
                  Nilai maksimal: {task.nilai_maks}
                </p>
                <div className="mt-auto grid grid-cols-2 gap-x-2 gap-y-1 border-t border-slate-100 pt-4">
                  {isTeacher ? (
                    <Button
                      onClick={() => openTask(task)}
                      size="small"
                      variant="secondary"
                    >
                      Lihat tugas
                    </Button>
                  ) : (
                    <Link
                      className="col-span-2 inline-flex min-h-10 items-center justify-center rounded-full border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      href={`/siswa/tugas/${task.id}`}
                    >
                      Lihat detail &amp; kumpulkan
                    </Link>
                  )}
                  {isTeacher && (
                    <>
                      <Button
                        aria-label={`Edit tugas ${task.judul}`}
                        onClick={() => openEdit(task)}
                        size="small"
                        variant="secondary"
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                        Edit
                      </Button>
                      <Button
                        aria-label={`Hapus tugas ${task.judul}`}
                        className="justify-self-start"
                        onClick={() => void deleteTask(task)}
                        size="small"
                        variant="quiet"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                        Hapus
                      </Button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>

      <Modal
        description="Field dan file dikirim sesuai kontrak API tugas."
        footer={
          <>
            <Button
              disabled={working}
              onClick={() => setIsFormOpen(false)}
              variant="secondary"
            >
              Batal
            </Button>
            <Button disabled={working} form="task-form" type="submit">
              {working
                ? "Menyimpan…"
                : editing
                  ? "Simpan perubahan"
                  : "Buat tugas"}
            </Button>
          </>
        }
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editing ? "Edit tugas" : "Buat tugas"}
      >
        <form className="space-y-4" id="task-form" onSubmit={saveTask}>
          {!editing && (
            <label
              className="block text-sm font-medium text-slate-800"
              htmlFor="task-form-class"
            >
              Kelas
              <SelectField
                className="mt-1"
                id="task-form-class"
                onChange={setClassId}
                options={[
                  { value: "", label: "Pilih kelas" },
                  ...classes.map((kelas) => ({
                    value: String(kelas.id),
                    label: kelas.nama,
                  })),
                ]}
                required
                value={classId}
              />
            </label>
          )}
          <Input
            id="task-title"
            label="Judul"
            onChange={(event) =>
              setForm({ ...form, judul: event.target.value })
            }
            required
            value={form.judul}
          />
          <label
            className="block text-sm font-medium"
            htmlFor="task-description"
          >
            Deskripsi (opsional)
            <textarea
              className="mt-1 block min-h-24 w-full rounded-md border border-slate-300 p-3"
              id="task-description"
              onChange={(event) =>
                setForm({ ...form, deskripsi: event.target.value })
              }
              value={form.deskripsi}
            />
          </label>
          <DateTimePicker
            id="task-deadline"
            label="Tenggat"
            onChange={(deadline) => setForm({ ...form, deadline })}
            required
            type="date"
            value={form.deadline}
          />
          <Input
            id="task-max-score"
            label="Nilai maksimal (1–1000)"
            max={1000}
            min={1}
            onChange={(event) =>
              setForm({ ...form, nilai_maks: event.target.value })
            }
            required
            type="number"
            value={form.nilai_maks}
          />
          <FileUploadField
            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.jpg,.jpeg,.png"
            file={attachment}
            hint="Ukuran maksimal 10 MB."
            id="task-attachment"
            label={
              editing ? "Ganti lampiran (opsional)" : "Lampiran (opsional)"
            }
            onChange={setAttachment}
          />
          {editing?.file && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
              <span>Lampiran saat ini</span>
              <FilePreview
                fallbackName={`tugas-${editing.id}`}
                name={`Lampiran tugas · ${editing.judul}`}
                url={`/tugas/${editing.id}/download`}
              />
            </div>
          )}
          {error && (
            <p className="text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
        </form>
      </Modal>

      <Modal
        description={selected?.namaKelas ?? "Detail tugas"}
        footer={
          <>
            <Button onClick={() => setSelected(null)} variant="secondary">
              Tutup
            </Button>
            {!isTeacher && taskDetail && (
              <Button
                disabled={working}
                form="task-submission-form"
                type="submit"
              >
                {working
                  ? "Mengirim…"
                  : mySubmission
                    ? "Kirim ulang"
                    : "Kumpulkan tugas"}
              </Button>
            )}
          </>
        }
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        size="xl"
        title={selected?.judul ?? "Detail tugas"}
      >
        {detailLoading ? (
          <LoadingSkeleton className="space-y-4" label="Memuat detail tugas">
            <SkeletonBlock className="h-6 w-2/3" />
            <SkeletonBlock className="h-24 w-full rounded-lg" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
            <SkeletonBlock className="h-10 w-32 rounded-md" />
          </LoadingSkeleton>
        ) : taskDetail ? (
          <div className="space-y-5">
            {error && (
              <p
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                role="alert"
              >
                {error}
              </p>
            )}
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Informasi tugas
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {taskDetail.text || "Tidak ada deskripsi."}
                  </p>
                </div>
                {taskDetail.file && (
                  <div className="flex flex-wrap gap-2">
                    <FilePreview
                      fallbackName={`tugas-${selected?.id}`}
                      name={`Lampiran tugas · ${selected?.judul ?? ""}`}
                      url={`/tugas/${selected?.id}/download`}
                    />
                    <Button
                      onClick={() => selected && void downloadTask(selected)}
                      size="small"
                      variant="secondary"
                    >
                      Unduh lampiran tugas
                    </Button>
                  </div>
                )}
              </div>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-slate-50 px-3 py-2">
                  <dt className="text-xs font-medium text-slate-500">
                    Tenggat
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-800">
                    {formatDate(taskDetail.tenggat)}
                  </dd>
                </div>
                <div className="rounded-lg bg-slate-50 px-3 py-2">
                  <dt className="text-xs font-medium text-slate-500">
                    Nilai maksimal
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-800">
                    {taskDetail.nilai_maks}
                  </dd>
                </div>
              </dl>
            </section>

            {isTeacher ? (
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">
                    Pengumpulan siswa
                  </h3>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                    {submissions.length} pengumpulan
                  </span>
                </div>
                {submissions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm text-slate-500">
                    Belum ada pengumpulan untuk tugas ini.
                  </p>
                ) : (
                  submissions.map((submission) => {
                    const values = gradeValues[submission.id] ?? {
                      nilai:
                        submission.nilai === null
                          ? ""
                          : String(submission.nilai),
                      catatan: submission.catatan ?? "",
                    };
                    return (
                      <article
                        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                        key={submission.id}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h4 className="font-semibold text-slate-900">
                              {submission.siswa?.nama ??
                                `Siswa #${submission.user_id}`}
                            </h4>
                            <p className="mt-1 text-xs text-slate-500">
                              {submission.submitted_at
                                ? formatDate(submission.submitted_at)
                                : "Belum dikirim"}
                              {submission.terlambat ? " · Terlambat" : ""}
                            </p>
                          </div>
                          {submission.nilai !== null && (
                            <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">
                              {submission.nilai} / {selected?.nilai_maks}
                            </span>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                          {submission.jawaban || "Tidak ada jawaban teks."}
                        </p>
                        {submission.file && (
                          <div className="flex flex-wrap gap-2">
                            <FilePreview
                              fallbackName={`pengumpulan-${submission.id}`}
                              name={`File jawaban · ${submission.siswa?.nama ?? ""}`}
                              url={`/pengumpulan/${submission.id}/download`}
                            />
                            <Button
                              onClick={() =>
                                void downloadSubmission(submission)
                              }
                              size="small"
                              variant="secondary"
                            >
                              Unduh file jawaban
                            </Button>
                          </div>
                        )}
                        <div className="grid gap-3 sm:grid-cols-[minmax(8rem,0.6fr)_minmax(0,1.4fr)]">
                          <Input
                            id={`grade-${submission.id}`}
                            label={`Nilai (maks. ${selected?.nilai_maks})`}
                            max={selected?.nilai_maks}
                            min={0}
                            onChange={(event) =>
                              setGradeValues((current) => ({
                                ...current,
                                [submission.id]: {
                                  ...values,
                                  nilai: event.target.value,
                                },
                              }))
                            }
                            type="number"
                            value={values.nilai}
                          />
                          <Input
                            id={`feedback-${submission.id}`}
                            label="Catatan"
                            onChange={(event) =>
                              setGradeValues((current) => ({
                                ...current,
                                [submission.id]: {
                                  ...values,
                                  catatan: event.target.value,
                                },
                              }))
                            }
                            value={values.catatan}
                          />
                        </div>
                        <div className="flex justify-end">
                          <Button
                            disabled={working || !values.nilai}
                            onClick={() => void gradeSubmission(submission)}
                            size="small"
                          >
                            Simpan nilai
                          </Button>
                        </div>
                      </article>
                    );
                  })
                )}
              </section>
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                <section className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">
                      Pengumpulan saya
                    </h3>
                    {mySubmission && (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          mySubmission.nilai !== null && !mySubmission.terlambat
                            ? "bg-emerald-50 text-emerald-800"
                            : mySubmission.terlambat
                              ? "bg-amber-50 text-amber-800"
                              : "bg-sky-50 text-sky-800"
                        }`}
                      >
                        {mySubmission.nilai !== null
                          ? mySubmission.terlambat
                            ? "Dinilai · terlambat dikumpulkan"
                            : "Sudah dinilai"
                          : mySubmission.terlambat
                            ? "Terkumpul terlambat"
                            : "Sudah terkumpul"}
                      </span>
                    )}
                  </div>
                  {mySubmission ? (
                    <>
                      <dl className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                          <dt className="text-xs font-medium text-slate-500">
                            Waktu dikumpulkan
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800">
                            {formatDate(mySubmission.submitted_at)}
                          </dd>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                          <dt className="text-xs font-medium text-slate-500">
                            Nilai
                          </dt>
                          <dd className="mt-1 text-sm font-semibold text-slate-800">
                            {mySubmission.nilai !== null
                              ? `${mySubmission.nilai} / ${taskDetail.nilai_maks}`
                              : "Belum dinilai"}
                          </dd>
                        </div>
                      </dl>
                      {mySubmission.catatan && (
                        <p className="rounded-lg border border-slate-200 p-3 text-sm text-slate-700">
                          <span className="font-semibold">Catatan guru:</span>{" "}
                          {mySubmission.catatan}
                        </p>
                      )}
                      {mySubmission.file && (
                        <div className="flex flex-wrap gap-2">
                          <FilePreview
                            fallbackName={`pengumpulan-${mySubmission.id}`}
                            name="File jawaban saya"
                            url={`/pengumpulan/${mySubmission.id}/download`}
                          />
                          <Button
                            onClick={() =>
                              void downloadSubmission(mySubmission)
                            }
                            size="small"
                            variant="secondary"
                          >
                            Unduh file saya
                          </Button>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                      Tugas belum dikumpulkan.
                    </p>
                  )}
                </section>

                <form
                  className="space-y-4 rounded-xl border border-slate-200 p-4"
                  id="task-submission-form"
                  onSubmit={submitWork}
                >
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {mySubmission ? "Kirim ulang tugas" : "Kumpulkan tugas"}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Isi jawaban atau lampirkan file untuk dikumpulkan.
                    </p>
                  </div>
                  <label
                    className="block text-sm font-medium text-slate-800"
                    htmlFor="task-answer"
                  >
                    Jawaban
                    <textarea
                      className="mt-2 block min-h-32 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                      id="task-answer"
                      onChange={(event) => setAnswer(event.target.value)}
                      value={answer}
                    />
                  </label>
                  <FileUploadField
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.jpg,.jpeg,.png"
                    file={submissionFile}
                    id="submission-file"
                    label="File jawaban (opsional, maks. 10 MB)"
                    onChange={setSubmissionFile}
                  />
                </form>
              </div>
            )}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-500">
            {error || "Detail tugas tidak tersedia."}
          </p>
        )}
      </Modal>
    </div>
  );
}
