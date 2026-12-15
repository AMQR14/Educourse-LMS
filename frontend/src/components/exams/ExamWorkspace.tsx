"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CalendarClock, Clock3, FileQuestion, Pencil, Trash2 } from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import type {
  ApiItem,
  ApiList,
  HasilUjian,
  Kelas,
  OpsiSoal,
  SoalUjian,
  Ujian,
} from "@/lib/lms";
import {
  formatExamDate,
  localDateTimeForApi,
  parseLocalDateTime,
} from "@/lib/lms";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useConfirm } from "@/components/ui/ConfirmDialogProvider";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Table, { type TableColumn } from "@/components/ui/Table";
import { CardGridSkeleton, LoadingSkeleton, SkeletonBlock } from "@/components/ui/Skeleton";

type ExamRow = Ujian & {
  namaKelas: string;
  statusPengerjaan?: "checking" | "sudah" | "belum" | "unknown";
};
type ExamForm = {
  judul: string;
  text: string;
  waktu_mulai: string;
  waktu_selesai: string;
  durasi_menit: string;
  acak_soal: boolean;
  tampilkan_hasil: boolean;
  is_published: boolean;
};
type OptionForm = { label: string; teks: string; is_correct: boolean };
type QuestionForm = {
  soal: string;
  jenis: "pilihan_ganda" | "essay";
  bobot: string;
  urutan: string;
  kunci_essay: string;
};
type QuestionDraft = QuestionForm & { key: string; options: OptionForm[] };
type AttemptState = {
  hasil_id: number;
  mulai_at: string;
  batas_waktu: string | null;
};
type ClassMember = {
  id: number;
  nama: string;
  email: string;
  nis: string | null;
};
type ExamDetailResponse = ApiItem<Ujian>;

const blankExam: ExamForm = {
  judul: "",
  text: "",
  waktu_mulai: "",
  waktu_selesai: "",
  durasi_menit: "",
  acak_soal: false,
  tampilkan_hasil: true,
  is_published: false,
};
const blankQuestion: QuestionForm = {
  soal: "",
  jenis: "pilihan_ganda",
  bobot: "1",
  urutan: "0",
  kunci_essay: "",
};
const blankOptions = (): OptionForm[] => [
  { label: "A", teks: "", is_correct: true },
  { label: "B", teks: "", is_correct: false },
];

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Permintaan ujian gagal.";
}
function toDateInput(value: string | null | undefined): string {
  const date = parseLocalDateTime(value);
  if (!date) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function newQuestionDraft(
  urutan: number,
  jenis: QuestionForm["jenis"] = "pilihan_ganda",
): QuestionDraft {
  return {
    key: crypto.randomUUID(),
    soal: "",
    jenis,
    bobot: "1",
    urutan: String(urutan),
    kunci_essay: "",
    options: blankOptions(),
  };
}
function nextQuestionOrder(questions: SoalUjian[] = []): number {
  return questions.reduce(
    (next, question) => Math.max(next, question.urutan + 1),
    0,
  );
}
function isQuestionDraftComplete(draft: QuestionDraft): boolean {
  const validBasics =
    Boolean(draft.soal.trim()) &&
    Number.isInteger(Number(draft.bobot)) &&
    Number(draft.bobot) >= 1 &&
    Number(draft.bobot) <= 1000 &&
    Number.isInteger(Number(draft.urutan)) &&
    Number(draft.urutan) >= 0 &&
    Number(draft.urutan) <= 65535;
  if (!validBasics) return false;
  return (
    draft.jenis === "essay" ||
    (draft.options.length >= 2 &&
      draft.options.length <= 5 &&
      draft.options.every(
        (option) => Boolean(option.label.trim()) && Boolean(option.teks.trim()),
      ) &&
      draft.options.filter((option) => option.is_correct).length === 1)
  );
}

function examScheduleLabel(exam: ExamRow): string {
  if (!exam.waktu_mulai) return "Belum dijadwalkan";
  const start = parseLocalDateTime(exam.waktu_mulai);
  const end = parseLocalDateTime(exam.waktu_selesai);
  const now = Date.now();
  if (start && start.getTime() > now) return "Akan datang";
  if (end && end.getTime() < now) return "Selesai";
  if (start) return "Sedang berlangsung";
  return "Belum dijadwalkan";
}

export default function ExamWorkspace({ role }: { role: "guru" | "siswa" }) {
  const confirm = useConfirm();
  const router = useRouter();
  const isTeacher = role === "guru";
  const [classes, setClasses] = useState<Kelas[]>([]);
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [classId, setClassId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<ExamRow | null>(null);
  const [examDetail, setExamDetail] = useState<Ujian | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [working, setWorking] = useState(false);
  const [isExamFormOpen, setIsExamFormOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamRow | null>(null);
  const [examForm, setExamForm] = useState<ExamForm>(blankExam);
  const [isQuestionFormOpen, setIsQuestionFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<SoalUjian | null>(
    null,
  );
  const [questionForm, setQuestionForm] = useState<QuestionForm>(blankQuestion);
  const [options, setOptions] = useState<OptionForm[]>(blankOptions);
  const [questionDrafts, setQuestionDrafts] = useState<QuestionDraft[]>([]);
  const [draftIndex, setDraftIndex] = useState(0);
  const [draftReport, setDraftReport] = useState("");
  const [draftError, setDraftError] = useState<Record<string, string>>({});
  const [uncertainDrafts, setUncertainDrafts] = useState<
    Record<string, number[]>
  >({});
  const [reconcilingDraft, setReconcilingDraft] = useState<string | null>(null);
  const [classMembers, setClassMembers] = useState<ClassMember[] | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [results, setResults] = useState<HasilUjian[]>([]);
  const [gradeForm, setGradeForm] = useState<
    Record<string, { skor: string; catatan: string }>
  >({});
  const [attempt, setAttempt] = useState<AttemptState | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [myResult, setMyResult] = useState<HasilUjian | null>(null);
  const [answerValues, setAnswerValues] = useState<
    Record<number, { opsi_soal_id: string; jawaban_essay: string }>
  >({});
  const [answerSaveStatus, setAnswerSaveStatus] = useState<
    Record<number, string>
  >({});
  const [studentQuestionIndex, setStudentQuestionIndex] = useState(0);
  const answerTimers = useRef<Record<number, number>>({});
  const answerRequests = useRef<Record<number, Promise<boolean> | undefined>>(
    {},
  );
  const [resultNotice, setResultNotice] = useState("");

  const loadExams = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const classResponse = await apiRequest<ApiList<Kelas>>("/kelas");
      setClasses(classResponse.data);
      const lists = await Promise.all(
        classResponse.data.map(async (kelas) => {
          const response = await apiRequest<ApiList<Ujian>>(
            `/kelas/${kelas.id}/ujian`,
          );
          return response.data.map((ujian) => ({
            ...ujian,
            namaKelas: kelas.nama,
          }));
        }),
      );
      const rows = lists.flat();
      if (isTeacher) setExams(rows);
      else {
        const rowsWithStatus = rows.map((row): ExamRow => ({
          ...row,
          statusPengerjaan: row.hasil_saya || row.hasil_disembunyikan ? "sudah" : "belum",
        }));
        setExams(rowsWithStatus);
      }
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
    void loadExams();
  }, [loadExams]);

  useEffect(
    () => () => {
      Object.values(answerTimers.current).forEach((timer) =>
        window.clearTimeout(timer),
      );
    },
    [],
  );

  useEffect(() => {
    if (!attempt?.batas_waktu) {
      setRemainingSeconds(null);
      return;
    }
    const updateRemaining = () => {
      const deadline = parseLocalDateTime(attempt.batas_waktu);
      setRemainingSeconds(
        deadline
          ? Math.max(0, Math.ceil((deadline.getTime() - Date.now()) / 1000))
          : null,
      );
    };
    updateRemaining();
    const intervalId = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(intervalId);
  }, [attempt?.batas_waktu]);

  async function openExam(row: ExamRow) {
    setSelected(row);
    setExamDetail(null);
    setResults([]);
    setClassMembers(null);
    setAttempt(null);
    setMyResult(null);
    setAnswerValues({});
    setStudentQuestionIndex(0);
    setError(null);
    setResultNotice("");
    setDetailLoading(true);
    try {
      const detailResponse = await apiRequest<ApiItem<Ujian>>(
        `/ujian/${row.id}`,
      );
      setExamDetail(
        isTeacher
          ? {
              ...detailResponse.data,
              soal: [...(detailResponse.data.soal ?? [])].sort(
                (left, right) => left.urutan - right.urutan,
              ),
            }
          : detailResponse.data,
      );
      if (isTeacher) {
        const [resultsResponse, membersResponse] = await Promise.all([
          apiRequest<ApiList<HasilUjian>>(`/ujian/${row.id}/hasil`),
          apiRequest<ApiList<ClassMember>>(`/kelas/${row.kelas_id}/anggota`),
        ]);
        setResults(resultsResponse.data);
        setClassMembers(membersResponse.data);
      } else {
        try {
          const resultResponse = await apiRequest<ApiItem<HasilUjian | null>>(
            `/ujian/${row.id}/hasil-saya`,
          );
          setMyResult(resultResponse.data);
          const answers = resultResponse.data?.jawaban ?? [];
          setAnswerValues(
            Object.fromEntries(
              answers.map((answer) => [
                answer.soal_id,
                {
                  opsi_soal_id: answer.opsi_soal_id?.toString() ?? "",
                  jawaban_essay: answer.jawaban_essay ?? "",
                },
              ]),
            ),
          );
          setAnswerSaveStatus(
            Object.fromEntries(
              answers.map((answer) => [answer.soal_id, "Tersimpan"]),
            ),
          );
          if (resultResponse.data?.status === "berlangsung") {
            const startResponse = await apiRequest<ApiItem<AttemptState>>(
              `/ujian/${row.id}/start`,
              { method: "POST" },
            );
            setAttempt(startResponse.data);
          }
        } catch (resultError) {
          if (!(resultError instanceof ApiError && resultError.status === 403))
            throw resultError;
          setResultNotice(
            "Hasil ujian belum dapat dilihat sesuai pengaturan Guru.",
          );
        }
      }
    } catch (detailError) {
      setError(errorMessage(detailError));
    } finally {
      setDetailLoading(false);
    }
  }

  function openNewExam() {
    setEditingExam(null);
    setExamForm(blankExam);
    setError(null);
    setIsExamFormOpen(true);
  }
  function openEditExam(exam: ExamRow) {
    setEditingExam(exam);
    setExamForm({
      judul: exam.judul,
      text: exam.text ?? "",
      waktu_mulai: toDateInput(exam.waktu_mulai),
      waktu_selesai: toDateInput(exam.waktu_selesai),
      durasi_menit: exam.durasi_menit?.toString() ?? "",
      acak_soal: exam.acak_soal,
      tampilkan_hasil: exam.tampilkan_hasil,
      is_published: exam.is_published,
    });
    setError(null);
    setIsExamFormOpen(true);
  }

  async function saveExam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    const submitter = (event.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    const action = submitter?.value === "questions" ? "questions" : "draft";
    if (!editingExam && !classId) {
      setError("Pilih kelas terlebih dahulu.");
      return;
    }
    if (
      examForm.is_published &&
      !editingExam?.is_published &&
      !(await confirm({
        title: "Publikasikan ujian?",
        message: "Siswa di kelas ini dapat melihat dan memulai ujian sesuai jadwal.",
        confirmLabel: "Publikasikan",
      }))
    )
      return;
    setWorking(true);
    setError(null);
    const body = {
      judul: examForm.judul.trim(),
      text: examForm.text.trim() || null,
      waktu_mulai: localDateTimeForApi(examForm.waktu_mulai),
      waktu_selesai: localDateTimeForApi(examForm.waktu_selesai),
      durasi_menit: examForm.durasi_menit
        ? Number(examForm.durasi_menit)
        : null,
      acak_soal: examForm.acak_soal,
      tampilkan_hasil: examForm.tampilkan_hasil,
      is_published: editingExam ? examForm.is_published : false,
    };
    try {
      let savedExam: Ujian;
      if (editingExam) {
        const response = await apiRequest<ApiItem<Ujian>>(
          `/ujian/${editingExam.id}`,
          { method: "PUT", body },
        );
        savedExam = response.data;
      } else {
        const response = await apiRequest<ApiItem<Ujian>>(
          `/kelas/${classId}/ujian`,
          { method: "POST", body },
        );
        savedExam = response.data;
      }
      setIsExamFormOpen(false);
      if (!editingExam && action === "questions") {
        router.push(`/guru/ujian/${savedExam.id}/soal`);
        return;
      }
      setNotice(
        editingExam
          ? "Ujian berhasil diperbarui."
          : "Ujian tersimpan sebagai draft. Tambahkan soal atau mulai ujian dari daftar ujian.",
      );
      await loadExams();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setWorking(false);
    }
  }

  async function publishExam(exam: ExamRow) {
    if (!(await confirm({
      title: "Mulai ujian?",
      message: `Ujian “${exam.judul}” akan dipublikasikan dan dapat dilihat siswa sesuai jadwal.`,
      confirmLabel: "Mulai ujian",
    })))
      return;
    setWorking(true);
    setError(null);
    try {
      const detail = await apiRequest<ApiItem<Ujian>>(`/ujian/${exam.id}`);
      if (!detail.data.soal?.length) {
        setError("Tambahkan minimal satu soal sebelum mulai ujian.");
        return;
      }
      const current = detail.data;
      await apiRequest<ApiItem<Ujian>>(`/ujian/${exam.id}`, {
        method: "PUT",
        body: {
          judul: current.judul,
          text: current.text,
          waktu_mulai: current.waktu_mulai,
          waktu_selesai: current.waktu_selesai,
          durasi_menit: current.durasi_menit,
          acak_soal: current.acak_soal,
          tampilkan_hasil: current.tampilkan_hasil,
          is_published: true,
        },
      });
      setNotice("Ujian berhasil dimulai dan dipublikasikan.");
      await loadExams();
    } catch (publishError) {
      setError(errorMessage(publishError));
    } finally {
      setWorking(false);
    }
  }

  async function deleteExam(exam: ExamRow) {
    if (!(await confirm({
      title: "Hapus ujian?",
      message: `Ujian “${exam.judul}” akan dihapus.`,
      confirmLabel: "Hapus ujian",
      tone: "danger",
    })))
      return;
    setError(null);
    try {
      const result = await apiRequest<{ message: string }>(
        `/ujian/${exam.id}`,
        { method: "DELETE" },
      );
      setNotice(result.message);
      if (selected?.id === exam.id) setSelected(null);
      await loadExams();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  function openQuestionForm(question?: SoalUjian) {
    setEditingQuestion(question ?? null);
    setDraftReport("");
    if (question) {
      setQuestionForm({
        soal: question.soal,
        jenis: question.jenis,
        bobot: String(question.bobot),
        urutan: String(question.urutan),
        kunci_essay: question.kunci_essay ?? "",
      });
      setOptions(
        question.opsi.map((option) => ({
          label: option.label,
          teks: option.teks,
          is_correct: Boolean(option.is_correct),
        })),
      );
    } else {
      const nextOrder =
        nextQuestionOrder(examDetail?.soal) + questionDrafts.length;
      setQuestionForm({ ...blankQuestion, urutan: String(nextOrder) });
      setOptions(blankOptions());
      setQuestionDrafts((current) => [...current, newQuestionDraft(nextOrder)]);
      setDraftIndex(questionDrafts.length);
    }
    setError(null);
    setIsQuestionFormOpen(true);
  }

  async function saveQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || working) return;
    if (!editingQuestion) {
      await saveQuestionDrafts();
      return;
    }
    if (
      !questionForm.soal.trim() ||
      !Number.isInteger(Number(questionForm.bobot)) ||
      Number(questionForm.bobot) < 1 ||
      Number(questionForm.bobot) > 1000 ||
      !Number.isInteger(Number(questionForm.urutan)) ||
      Number(questionForm.urutan) < 0 ||
      Number(questionForm.urutan) > 65535
    ) {
      setError(
        "Pertanyaan, bobot 1–1000, dan urutan bilangan bulat 0–65535 harus valid.",
      );
      return;
    }
    if (
      questionForm.jenis === "pilihan_ganda" &&
      (options.length < 2 ||
        options.length > 5 ||
        options.filter((option) => option.is_correct).length !== 1 ||
        options.some((option) => !option.label.trim() || !option.teks.trim()))
    ) {
      setError("Pilihan ganda perlu 2–5 opsi dan tepat satu jawaban benar.");
      return;
    }
    setWorking(true);
    setError(null);
    const body =
      questionForm.jenis === "pilihan_ganda"
        ? {
            soal: questionForm.soal.trim(),
            jenis: questionForm.jenis,
            bobot: Number(questionForm.bobot),
            urutan: Number(questionForm.urutan),
            opsi: options,
          }
        : {
            soal: questionForm.soal.trim(),
            jenis: questionForm.jenis,
            bobot: Number(questionForm.bobot),
            urutan: Number(questionForm.urutan),
            kunci_essay: questionForm.kunci_essay.trim() || null,
          };
    try {
      if (editingQuestion) {
        const { jenis: _jenis, ...updateBody } = body;
        await apiRequest<ApiItem<SoalUjian>>(
          `/ujian/${selected.id}/soal/${editingQuestion.id}`,
          { method: "PUT", body: updateBody },
        );
        setNotice("Soal berhasil diperbarui.");
      } else {
        await apiRequest<ApiItem<SoalUjian>>(`/ujian/${selected.id}/soal`, {
          method: "POST",
          body,
        });
        setNotice("Soal berhasil ditambahkan.");
      }
      setIsQuestionFormOpen(false);
      await refreshSelected();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setWorking(false);
    }
  }

  async function saveQuestionDrafts() {
    if (!selected || working) return;
    const invalid: Record<string, string> = {};
    questionDrafts.forEach((draft, index) => {
      if (
        !draft.soal.trim() ||
        !Number.isInteger(Number(draft.bobot)) ||
        Number(draft.bobot) < 1 ||
        Number(draft.bobot) > 1000 ||
        !Number.isInteger(Number(draft.urutan)) ||
        Number(draft.urutan) < 0 ||
        Number(draft.urutan) > 65535
      ) {
        invalid[draft.key] =
          `Soal ${index + 1}: pertanyaan, bobot 1–1000, dan urutan 0–65535 harus valid.`;
      } else if (
        draft.jenis === "pilihan_ganda" &&
        (draft.options.length < 2 ||
          draft.options.length > 5 ||
          draft.options.filter((option) => option.is_correct).length !== 1 ||
          draft.options.some(
            (option) => !option.label.trim() || !option.teks.trim(),
          ))
      ) {
        invalid[draft.key] =
          `Soal ${index + 1}: pilihan ganda perlu 2–5 opsi lengkap dan tepat satu jawaban benar.`;
      }
    });
    if (Object.keys(invalid).length) {
      setDraftError(invalid);
      setDraftReport("Periksa soal yang ditandai sebelum menyimpan.");
      setDraftIndex(questionDrafts.findIndex((draft) => invalid[draft.key]));
      return;
    }

    const blockedDrafts = questionDrafts.filter(
      (draft) => uncertainDrafts[draft.key],
    );
    if (blockedDrafts.length) {
      setDraftReport(
        "Rekonsiliasi soal dengan status request tidak pasti terlebih dahulu sebelum mencoba menyimpan ulang.",
      );
      return;
    }
    setWorking(true);
    setDraftError({});
    setDraftReport("Menyimpan soal…");
    const failed: QuestionDraft[] = [];
    let saved = 0;
    let uncertain = false;
    for (const [index, draft] of questionDrafts.entries()) {
      const body =
        draft.jenis === "pilihan_ganda"
          ? {
              soal: draft.soal.trim(),
              jenis: draft.jenis,
              bobot: Number(draft.bobot),
              urutan: Number(draft.urutan),
              opsi: draft.options,
            }
          : {
              soal: draft.soal.trim(),
              jenis: draft.jenis,
              bobot: Number(draft.bobot),
              urutan: Number(draft.urutan),
              kunci_essay: draft.kunci_essay.trim() || null,
            };
      try {
        await apiRequest<ApiItem<SoalUjian>>(`/ujian/${selected.id}/soal`, {
          method: "POST",
          body,
        });
        saved += 1;
        setDraftReport(
          `Menyimpan… ${saved + failed.length} dari ${questionDrafts.length} diproses.`,
        );
      } catch (saveError) {
        failed.push(draft);
        if (saveError instanceof ApiError && saveError.status < 500) {
          setDraftError((current) => ({
            ...current,
            [draft.key]: errorMessage(saveError),
          }));
        } else {
          uncertain = true;
          const notAttempted = questionDrafts.slice(index + 1);
          failed.push(...notAttempted);
          const knownIds = (examDetail?.soal ?? []).map(
            (question) => question.id,
          );
          setUncertainDrafts((current) => ({
            ...current,
            [draft.key]: knownIds,
          }));
          setDraftError((current) => ({
            ...current,
            [draft.key]:
              "Status penyimpanan belum dapat dipastikan. Periksa daftar soal dari server sebelum mencoba lagi.",
          }));
          break;
        }
      }
    }
    setWorking(false);
    if (saved > 0) {
      setQuestionDrafts(failed);
      setDraftIndex(0);
      try {
        await refreshSelected();
      } catch (refreshError) {
        setError(
          `Soal berhasil dikirim, tetapi daftar soal gagal dimuat ulang: ${errorMessage(refreshError)}`,
        );
      }
    }
    if (failed.length) {
      setDraftReport(
        uncertain
          ? `${saved} soal terkonfirmasi berhasil. Ada soal dengan status request tidak pasti dan soal berikutnya belum dikirim. Periksa daftar soal server sebelum mencoba lagi.`
          : `${saved} soal berhasil disimpan; ${failed.length} ditolak API. Hanya soal yang ditolak yang tersisa untuk diperbaiki atau dikirim ulang.`,
      );
    } else {
      setDraftReport(`${saved} soal berhasil disimpan.`);
      setNotice(`${saved} soal berhasil disimpan.`);
      setIsQuestionFormOpen(false);
    }
  }

  async function reconcileQuestionDraft(draft: QuestionDraft) {
    if (!selected || reconcilingDraft) return;
    setReconcilingDraft(draft.key);
    try {
      const latest = await apiRequest<ExamDetailResponse>(
        `/ujian/${selected.id}`,
      );
      const currentQuestions = latest.data.soal ?? [];
      const knownIds = new Set(uncertainDrafts[draft.key] ?? []);
      const matches = currentQuestions.filter((question) => {
        if (
          knownIds.has(question.id) ||
          question.soal !== draft.soal.trim() ||
          question.jenis !== draft.jenis ||
          question.bobot !== Number(draft.bobot) ||
          question.urutan !== Number(draft.urutan)
        )
          return false;
        if (draft.jenis === "essay")
          return (
            (question.kunci_essay ?? null) ===
            (draft.kunci_essay.trim() || null)
          );
        if (question.opsi.length !== draft.options.length) return false;
        return draft.options.every((option) =>
          question.opsi.some(
            (saved) =>
              saved.label === option.label &&
              saved.teks === option.teks &&
              Boolean(saved.is_correct) === option.is_correct,
          ),
        );
      });
      setExamDetail(
        isTeacher
          ? {
              ...latest.data,
              soal: [...currentQuestions].sort(
                (left, right) => left.urutan - right.urutan,
              ),
            }
          : latest.data,
      );
      if (matches.length === 1) {
        setQuestionDrafts((current) =>
          current.filter((item) => item.key !== draft.key),
        );
        setUncertainDrafts((current) => {
          const next = { ...current };
          delete next[draft.key];
          return next;
        });
        setDraftError((current) => {
          const next = { ...current };
          delete next[draft.key];
          return next;
        });
        setDraftReport(
          "Rekonsiliasi mengonfirmasi soal tersimpan di server; soal telah dikeluarkan dari draft.",
        );
      } else if (matches.length === 0) {
        setUncertainDrafts((current) => {
          const next = { ...current };
          delete next[draft.key];
          return next;
        });
        setDraftError((current) => ({
          ...current,
          [draft.key]:
            "Soal tidak ditemukan pada data server terbaru. Status sudah direkonsiliasi; koreksi draft atau coba simpan kembali.",
        }));
        setDraftReport(
          "Data terbaru server tidak menunjukkan soal ini setelah request gagal. Anda dapat mencoba ulang setelah memeriksa isinya.",
        );
      } else {
        setDraftReport(
          "Ada beberapa soal baru yang sama dengan draft ini. Status tetap ditahan; periksa daftar soal server secara manual sebelum melanjutkan.",
        );
      }
    } catch (reconcileError) {
      setDraftReport(
        `Rekonsiliasi gagal; soal tetap diblokir agar tidak terduplikasi. ${errorMessage(reconcileError)}`,
      );
    } finally {
      setReconcilingDraft(null);
    }
  }

  function addQuestionDraft(jenis: QuestionForm["jenis"]) {
    const draft = newQuestionDraft(
      nextQuestionOrder(examDetail?.soal) + questionDrafts.length,
      jenis,
    );
    setQuestionDrafts((current) => [...current, draft]);
    setDraftIndex(questionDrafts.length);
  }

  function duplicateSavedQuestion(question: SoalUjian) {
    const draft: QuestionDraft = {
      key: crypto.randomUUID(),
      soal: question.soal,
      jenis: question.jenis,
      bobot: String(question.bobot),
      urutan: String(
        nextQuestionOrder(examDetail?.soal) + questionDrafts.length,
      ),
      kunci_essay: question.kunci_essay ?? "",
      options: question.opsi.map((option) => ({
        label: option.label,
        teks: option.teks,
        is_correct: Boolean(option.is_correct),
      })),
    };
    setQuestionDrafts((current) => [...current, draft]);
    setDraftIndex(questionDrafts.length);
    setEditingQuestion(null);
    setDraftReport(
      "Duplikat menjadi draft baru. Periksa dan simpan melalui endpoint soal.",
    );
    setIsQuestionFormOpen(true);
  }

  function duplicateQuestionDraft(index: number) {
    const current = questionDrafts[index];
    const copy: QuestionDraft = {
      ...current,
      key: crypto.randomUUID(),
      soal: `${current.soal} (salinan)`,
      urutan: String(
        nextQuestionOrder(examDetail?.soal) + questionDrafts.length,
      ),
      options: current.options.map((option) => ({ ...option })),
    };
    setQuestionDrafts((drafts) =>
      [...drafts.slice(0, index + 1), copy, ...drafts.slice(index + 1)].map(
        (draft, position) => ({
          ...draft,
          urutan: String(nextQuestionOrder(examDetail?.soal) + position),
        }),
      ),
    );
    setDraftIndex(index + 1);
  }

  function moveQuestionDraft(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= questionDrafts.length) return;
    setQuestionDrafts((drafts) => {
      const updated = [...drafts];
      [updated[index], updated[target]] = [updated[target], updated[index]];
      return updated.map((draft, position) => ({
        ...draft,
        urutan: String(nextQuestionOrder(examDetail?.soal) + position),
      }));
    });
    setDraftIndex(target);
  }

  async function refreshSelected() {
    if (!selected) return;
    const response = await apiRequest<ApiItem<Ujian>>(`/ujian/${selected.id}`);
    setExamDetail(
      isTeacher
        ? {
            ...response.data,
            soal: [...(response.data.soal ?? [])].sort(
              (left, right) => left.urutan - right.urutan,
            ),
          }
        : response.data,
    );
  }

  async function deleteQuestion(question: SoalUjian) {
    if (
      !selected ||
      !(await confirm({
        title: "Hapus soal?",
        message: "Soal ini akan dihapus dari ujian.",
        confirmLabel: "Hapus soal",
        tone: "danger",
      }))
    )
      return;
    try {
      await apiRequest<{ message: string }>(
        `/ujian/${selected.id}/soal/${question.id}`,
        { method: "DELETE" },
      );
      setNotice("Soal berhasil dihapus.");
      await refreshSelected();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  async function moveSavedQuestion(question: SoalUjian, amount: -1 | 1) {
    if (!selected || working || results.length > 0) return;
    const orderedQuestions = [...(examDetail?.soal ?? [])].sort(
      (left, right) => left.urutan - right.urutan,
    );
    const currentIndex = orderedQuestions.findIndex(
      (item) => item.id === question.id,
    );
    const neighbor = orderedQuestions[currentIndex + amount];
    if (!neighbor) return;
    const usedOrders = new Set(orderedQuestions.map((item) => item.urutan));
    let temporaryOrder =
      orderedQuestions.reduce(
        (largest, item) => Math.max(largest, item.urutan),
        -1,
      ) + 1;
    if (temporaryOrder > 65535)
      temporaryOrder =
        Array.from({ length: 65536 }, (_, index) => index).find(
          (value) => !usedOrders.has(value),
        ) ?? -1;
    if (temporaryOrder < 0) {
      setError(
        "Tidak ada nilai urutan sementara yang tersedia untuk memindahkan soal.",
      );
      return;
    }
    setWorking(true);
    setError(null);
    try {
      await apiRequest<ApiItem<SoalUjian>>(
        `/ujian/${selected.id}/soal/${question.id}`,
        { method: "PUT", body: { urutan: temporaryOrder } },
      );
      await apiRequest<ApiItem<SoalUjian>>(
        `/ujian/${selected.id}/soal/${neighbor.id}`,
        { method: "PUT", body: { urutan: question.urutan } },
      );
      await apiRequest<ApiItem<SoalUjian>>(
        `/ujian/${selected.id}/soal/${question.id}`,
        { method: "PUT", body: { urutan: neighbor.urutan } },
      );
      await refreshSelected();
      setNotice("Urutan soal diperbarui.");
    } catch (orderError) {
      try {
        await refreshSelected();
      } catch {
        /* keep the original update error */
      }
      setError(
        `Pengurutan tidak selesai sepenuhnya. Periksa urutan yang dimuat ulang sebelum mencoba lagi. ${errorMessage(orderError)}`,
      );
    } finally {
      setWorking(false);
    }
  }

  async function gradeEssay(
    result: HasilUjian,
    answerId: number,
    questionId: number,
  ) {
    if (!selected) return;
    const key = `${result.id}-${answerId}`;
    const values = gradeForm[key] ?? { skor: "", catatan: "" };
    setWorking(true);
    setError(null);
    try {
      await apiRequest<ApiItem<HasilUjian>>(
        `/ujian/${selected.id}/hasil/${result.id}/soal/${questionId}/grade`,
        {
          method: "PUT",
          body: { skor: Number(values.skor), catatan: values.catatan || null },
        },
      );
      const refreshed = await apiRequest<ApiList<HasilUjian>>(
        `/ujian/${selected.id}/hasil`,
      );
      setResults(refreshed.data);
      setNotice("Jawaban esai berhasil dinilai.");
    } catch (gradeError) {
      setError(errorMessage(gradeError));
    } finally {
      setWorking(false);
    }
  }

  async function startExam() {
    if (!selected) return;
    setWorking(true);
    setError(null);
    try {
      const response = await apiRequest<ApiItem<AttemptState>>(
        `/ujian/${selected.id}/start`,
        { method: "POST" },
      );
      setAttempt(response.data);
      setNotice(response.message ?? "Ujian dimulai.");
    } catch (startError) {
      setError(errorMessage(startError));
    } finally {
      setWorking(false);
    }
  }

  async function saveAnswer(question: SoalUjian) {
    if (!selected || !attempt || working) return;
    const timer = answerTimers.current[question.id];
    if (timer) window.clearTimeout(timer);
    const values = answerValues[question.id] ?? {
      opsi_soal_id: "",
      jawaban_essay: "",
    };
    await saveAnswerValue(question, values);
  }

  async function saveAnswerValue(
    question: SoalUjian,
    values: { opsi_soal_id: string; jawaban_essay: string },
  ): Promise<boolean> {
    if (!selected || !attempt) return false;
    const body =
      question.jenis === "pilihan_ganda"
        ? { opsi_soal_id: Number(values.opsi_soal_id) }
        : { jawaban_essay: values.jawaban_essay };
    const existing = answerRequests.current[question.id];
    if (existing) await existing.catch(() => undefined);
    const request = (async () => {
      setAnswerSaveStatus((current) => ({
        ...current,
        [question.id]: "Menyimpan…",
      }));
      try {
        await apiRequest<ApiItem<unknown>>(
          `/ujian/${selected.id}/jawaban/${question.id}`,
          { method: "PUT", body },
        );
        setAnswerSaveStatus((current) => ({
          ...current,
          [question.id]: "Tersimpan",
        }));
      } catch (answerError) {
        setError(errorMessage(answerError));
        setAnswerSaveStatus((current) => ({
          ...current,
          [question.id]: "Gagal disimpan",
        }));
        return false;
      }
      return true;
    })();
    answerRequests.current[question.id] = request;
    try {
      return await request;
    } finally {
      answerRequests.current[question.id] = undefined;
    }
  }

  function queueAnswerSave(
    question: SoalUjian,
    values: { opsi_soal_id: string; jawaban_essay: string },
  ) {
    if (!attempt) return;
    const timer = answerTimers.current[question.id];
    if (timer) window.clearTimeout(timer);
    setAnswerSaveStatus((current) => ({
      ...current,
      [question.id]: "Menunggu penyimpanan…",
    }));
    answerTimers.current[question.id] = window.setTimeout(() => {
      delete answerTimers.current[question.id];
      void saveAnswerValue(question, values).catch(() => undefined);
    }, 650);
  }

  async function finishExam() {
    if (!selected || !attempt || working) return;
    const savedAnswers =
      examDetail?.soal?.filter((question) => {
        const answer = answerValues[question.id];
        return question.jenis === "pilihan_ganda"
          ? Boolean(answer?.opsi_soal_id)
          : Boolean(answer?.jawaban_essay.trim());
      }).length ?? 0;
    const totalQuestions = examDetail?.soal?.length ?? 0;
    if (!(await confirm({
      title: "Kumpulkan ujian?",
      message: `${savedAnswers} dari ${totalQuestions} soal sudah terisi. Jawaban akan disimpan sebelum ujian dikumpulkan.`,
      confirmLabel: "Kumpulkan ujian",
    })))
      return;
    setWorking(true);
    setError(null);
    for (const question of examDetail?.soal ?? []) {
      const timer = answerTimers.current[question.id];
      if (timer) window.clearTimeout(timer);
      delete answerTimers.current[question.id];
      const values = answerValues[question.id];
      const isAnswered =
        question.jenis === "pilihan_ganda"
          ? Boolean(values?.opsi_soal_id)
          : Boolean(values?.jawaban_essay.trim());
      if (isAnswered) {
        const saved = await saveAnswerValue(question, values);
        if (!saved) {
          setWorking(false);
          return;
        }
      }
    }
    try {
      const response = await apiRequest<ApiItem<HasilUjian>>(
        `/ujian/${selected.id}/finish`,
        { method: "POST" },
      );
      setAttempt(null);
      setNotice(response.message ?? "Ujian dikumpulkan.");
      try {
        const resultResponse = await apiRequest<ApiItem<HasilUjian | null>>(
          `/ujian/${selected.id}/hasil-saya`,
        );
        setMyResult(resultResponse.data);
      } catch (resultError) {
        if (!(resultError instanceof ApiError && resultError.status === 403))
          throw resultError;
        setResultNotice(
          "Ujian sudah dikumpulkan. Hasil disembunyikan sesuai pengaturan Guru.",
        );
      }
    } catch (finishError) {
      setError(errorMessage(finishError));
    } finally {
      setWorking(false);
    }
  }

  const filteredExams = exams.filter((exam) => {
    const matchesSearch = `${exam.judul} ${exam.text ?? ""} ${exam.namaKelas}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    const matchesStatus =
      !statusFilter ||
      (statusFilter === "published" ? exam.is_published : !exam.is_published);
    return matchesSearch && matchesStatus;
  });
  const completedResults = results.filter(
    (result) => result.status === "selesai",
  );
  const pendingEssayResults = results.filter(
    (result) => result.status === "menunggu_penilaian",
  );
  const finalScores = completedResults
    .map((result) => result.skor)
    .filter((score) => Number.isFinite(score));
  const submittedResults = results.filter((result) =>
    Boolean(result.selesai_at),
  );
  const notStartedCount = classMembers?.filter(
    (member) => !results.some((result) => result.user_id === member.id),
  ).length;
  const rankedResults = [...completedResults].sort(
    (left, right) => right.skor - left.skor,
  );
  let previousScore: number | null = null;
  let rank = 0;
  const rankByResult = new Map<number, number>();
  rankedResults.forEach((result, index) => {
    if (previousScore !== result.skor) rank = index + 1;
    previousScore = result.skor;
    rankByResult.set(result.id, rank);
  });

  return (
    <div className="space-y-5">
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <p aria-live="polite" role="alert">
            {error}
          </p>
          <Button
            onClick={() =>
              selected ? void openExam(selected) : void loadExams()
            }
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
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}
      {isTeacher && (
        <Card
          description="Ujian dibuat untuk satu kelas dan mengikuti aturan waktu backend."
          headerAction={
            <Button onClick={() => router.push("/guru/ujian/baru")}>
              Buat ujian
            </Button>
          }
          title="Kelola ujian"
        >
          <label
            className="block max-w-md text-sm font-medium"
            htmlFor="exam-class"
          >
            Kelas
            <select
              className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 bg-white px-3"
              id="exam-class"
              onChange={(event) => setClassId(event.target.value)}
              value={classId}
            >
              <option value="">Pilih kelas</option>
              {classes.map((kelas) => (
                <option key={kelas.id} value={kelas.id}>
                  {kelas.nama}
                </option>
              ))}
            </select>
          </label>
        </Card>
      )}
      <Card
        aria-label="Daftar ujian"
        title={isTeacher ? "Daftar ujian" : "Ujian dari kelas saya"}
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_12rem]">
          <Input
            id="exam-search"
            label="Cari ujian"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Judul, deskripsi, atau kelas"
            value={search}
          />
          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-800"
              htmlFor="exam-status"
            >
              Status
            </label>
            <select
              className="block min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
              id="exam-status"
              onChange={(event) => setStatusFilter(event.target.value)}
              value={statusFilter}
            >
              <option value="">Semua status</option>
              <option value="published">Dipublikasikan</option>
              {isTeacher && <option value="draft">Draft</option>}
            </select>
          </div>
        </div>
        {loading ? (
          <CardGridSkeleton count={3} label="Memuat ujian" cardClassName="flex min-h-72 flex-col rounded-lg border border-slate-200 bg-white p-4 shadow-sm" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" />
        ) : error ? (
          <div className="py-8 text-center text-sm text-red-700">
            Daftar ujian gagal dimuat. Periksa pesan di atas, lalu muat ulang
            halaman.
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center">
            <FileQuestion aria-hidden="true" className="mx-auto size-8 text-slate-400" />
            <p className="mt-3 font-medium text-slate-700">
              {exams.length ? "Tidak ada ujian yang cocok" : "Belum ada ujian"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {exams.length
                ? "Ubah pencarian atau filter untuk melihat ujian lainnya."
                : isTeacher
                  ? "Buat ujian pertama untuk kelas Anda."
                  : "Ujian yang dipublikasikan Guru akan muncul di sini."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredExams.map((exam) => {
              const schedule = examScheduleLabel(exam);
              const studentStatus =
                exam.statusPengerjaan === "sudah"
                  ? "Sudah dikerja"
                  : exam.statusPengerjaan === "belum"
                    ? "Belum dikerja"
                    : exam.statusPengerjaan === "checking"
                      ? "Memeriksa…"
                      : "Status tidak tersedia";
              return (
                <article
                  className="flex min-h-72 flex-col rounded-lg border border-slate-200 p-4"
                  key={exam.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-10 place-items-center rounded-lg bg-teal-50 text-teal-700">
                      <FileQuestion aria-hidden="true" className="size-5" />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isTeacher ? exam.is_published ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600" : exam.statusPengerjaan === "sudah" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}
                    >
                      {isTeacher
                        ? exam.is_published
                          ? "Dipublikasikan"
                          : "Draft"
                        : studentStatus}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {exam.judul}
                  </h3>
                  {isTeacher ? (
                    <p className="mt-1 text-xs font-semibold text-teal-700">
                      {exam.namaKelas}
                    </p>
                  ) : (
                    <Link
                      className="mt-1 inline-block text-xs font-semibold text-teal-800 hover:underline"
                      href={`/siswa/kelas/${exam.kelas_id}`}
                    >
                      {exam.namaKelas}
                    </Link>
                  )}
                  <p className="mt-3 line-clamp-2 text-sm leading-5 text-slate-600">
                    {exam.text || "Tidak ada deskripsi ujian."}
                  </p>
                  <div className="mt-4 space-y-2 text-sm text-slate-600">
                    <p className="flex items-center gap-2">
                      <CalendarClock aria-hidden="true" className="size-4" />
                      {formatExamDate(exam.waktu_mulai)}
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock3 aria-hidden="true" className="size-4" />
                      {exam.durasi_menit
                        ? `${exam.durasi_menit} menit`
                        : "Durasi tidak ditentukan"}
                      <span aria-hidden="true">·</span>
                      {schedule}
                    </p>
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2 pt-5">
                    <Button
                      onClick={() =>
                        router.push(
                          isTeacher
                            ? `/guru/ujian/${exam.id}`
                            : `/siswa/ujian/${exam.id}`,
                        )
                      }
                      size="small"
                      variant="secondary"
                    >
                      {isTeacher ? "Detail" : "Buka ujian"}
                    </Button>
                    {isTeacher && (
                      <>
                        <Button
                          onClick={() =>
                            router.push(`/guru/ujian/${exam.id}/soal`)
                          }
                          size="small"
                          variant="quiet"
                        >
                          Kelola soal
                        </Button>
                        {!exam.is_published && (
                          <Button
                            disabled={working}
                            onClick={() => void publishExam(exam)}
                            size="small"
                          >
                            Mulai
                          </Button>
                        )}
                        <Button
                          aria-label={`Edit ujian ${exam.judul}`}
                          onClick={() =>
                            router.push(`/guru/ujian/${exam.id}/edit`)
                          }
                          size="small"
                          variant="quiet"
                        >
                          <Pencil aria-hidden="true" className="size-4" />
                          Edit
                        </Button>
                        <Button
                          aria-label={`Hapus ujian ${exam.judul}`}
                          onClick={() => void deleteExam(exam)}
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
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        description={
          editingExam
            ? "Perbarui informasi sesuai pengaturan ujian."
            : "Simpan informasi sebagai draft, lalu lanjut ke halaman pengelolaan soal."
        }
        footer={
          <>
            <Button
              disabled={working}
              onClick={() => setIsExamFormOpen(false)}
              variant="secondary"
            >
              Batal
            </Button>
            {editingExam ? (
              <Button disabled={working} form="exam-form" type="submit">
                {working ? "Menyimpan…" : "Simpan perubahan"}
              </Button>
            ) : (
              <>
                <Button
                  disabled={working}
                  form="exam-form"
                  name="action"
                  value="draft"
                  type="submit"
                  variant="secondary"
                >
                  {working ? "Menyimpan…" : "Simpan draft"}
                </Button>
                <Button
                  disabled={working}
                  form="exam-form"
                  name="action"
                  value="questions"
                  type="submit"
                >
                  {working ? "Menyimpan…" : "Tambahkan soal"}
                </Button>
              </>
            )}
          </>
        }
        isOpen={isExamFormOpen}
        onClose={() => setIsExamFormOpen(false)}
        size="lg"
        title={editingExam ? "Edit ujian" : "Buat ujian"}
      >
        <form className="space-y-4" id="exam-form" onSubmit={saveExam}>
          {!editingExam && (
            <label
              className="block text-sm font-medium"
              htmlFor="exam-form-class"
            >
              Kelas
              <select
                className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 px-3"
                id="exam-form-class"
                onChange={(event) => setClassId(event.target.value)}
                required
                value={classId}
              >
                <option value="">Pilih kelas</option>
                {classes.map((kelas) => (
                  <option key={kelas.id} value={kelas.id}>
                    {kelas.nama}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Input
            id="exam-title"
            label="Judul"
            onChange={(event) =>
              setExamForm({ ...examForm, judul: event.target.value })
            }
            required
            value={examForm.judul}
          />
          <label className="block text-sm font-medium" htmlFor="exam-text">
            Deskripsi
            <textarea
              className="mt-1 block min-h-20 w-full rounded-md border border-slate-300 p-3"
              id="exam-text"
              onChange={(event) =>
                setExamForm({ ...examForm, text: event.target.value })
              }
              value={examForm.text}
            />
          </label>
          <Input
            id="exam-start"
            label="Waktu mulai"
            onChange={(event) =>
              setExamForm({ ...examForm, waktu_mulai: event.target.value })
            }
            type="datetime-local"
            value={examForm.waktu_mulai}
          />
          <Input
            id="exam-end"
            label="Waktu selesai"
            onChange={(event) =>
              setExamForm({ ...examForm, waktu_selesai: event.target.value })
            }
            type="datetime-local"
            value={examForm.waktu_selesai}
          />
          <Input
            id="exam-duration"
            label="Durasi (menit, 1–600)"
            max={600}
            min={1}
            onChange={(event) =>
              setExamForm({ ...examForm, durasi_menit: event.target.value })
            }
            type="number"
            value={examForm.durasi_menit}
          />
          <div className="space-y-2 text-sm">
            {(
              [
                ["acak_soal", "Acak urutan soal"],
                ["tampilkan_hasil", "Tampilkan hasil kepada siswa"],
              ] as const
            ).map(([key, label]) => (
              <label className="flex items-center gap-2" key={key}>
                <input
                  checked={examForm[key]}
                  onChange={(event) =>
                    setExamForm({ ...examForm, [key]: event.target.checked })
                  }
                  type="checkbox"
                />
                {label}
              </label>
            ))}
            {editingExam && (
              <label className="flex items-center gap-2">
                <input
                  checked={examForm.is_published}
                  onChange={(event) =>
                    setExamForm({
                      ...examForm,
                      is_published: event.target.checked,
                    })
                  }
                  type="checkbox"
                />
                Publikasikan ujian
              </label>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        description={selected?.namaKelas ?? "Detail ujian"}
        footer={
          <Button onClick={() => setSelected(null)} variant="secondary">
            Tutup
          </Button>
        }
        isOpen={Boolean(selected && !isQuestionFormOpen)}
        onClose={() => setSelected(null)}
        size="xl"
        title={selected?.judul ?? "Detail ujian"}
      >
        {detailLoading ? (
          <LoadingSkeleton className="space-y-4" label="Memuat detail ujian">
            <SkeletonBlock className="h-6 w-2/3" />
            <SkeletonBlock className="h-24 w-full rounded-lg" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
            <SkeletonBlock className="h-10 w-32 rounded-md" />
          </LoadingSkeleton>
        ) : (
          examDetail && (
            <div className="space-y-5">
              <div className="space-y-1 text-sm text-slate-600">
                <p className="whitespace-pre-wrap">
                  {examDetail.text || "Tidak ada deskripsi."}
                </p>
                <p>
                  Mulai: {formatExamDate(examDetail.waktu_mulai)} · Selesai:{" "}
                  {formatExamDate(examDetail.waktu_selesai)}
                </p>
                <p>
                  Durasi:{" "}
                  {examDetail.durasi_menit
                    ? `${examDetail.durasi_menit} menit`
                    : "Tidak ditentukan"}
                </p>
              </div>
              {isTeacher ? (
                <>
                  <section className="space-y-3 border-t pt-4">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-semibold">
                        Soal ({examDetail.soal?.length ?? 0})
                      </h3>
                      <Button
                        disabled={results.length > 0}
                        onClick={() => openQuestionForm()}
                        size="small"
                      >
                        Tambah soal
                      </Button>
                    </div>
                    {results.length > 0 && (
                      <p className="text-xs text-amber-800">
                        Soal tidak dapat diubah setelah ada siswa yang memulai
                        ujian.
                      </p>
                    )}
                    {examDetail.soal?.length ? (
                      examDetail.soal.map((question) => (
                        <article
                          className="rounded-lg border border-slate-200 p-3"
                          key={question.id}
                        >
                          <div className="flex flex-wrap justify-between gap-2">
                            <p className="font-medium">
                              {question.urutan + 1}. {question.soal}
                            </p>
                            <span className="text-xs text-slate-500">
                              {question.jenis} · {question.bobot} poin
                            </span>
                          </div>
                          {question.jenis === "pilihan_ganda" && (
                            <ul className="mt-2 space-y-1 text-sm text-slate-600">
                              {question.opsi.map((option) => (
                                <li key={option.id}>
                                  {option.label}. {option.teks}
                                  {option.is_correct ? " ✓" : ""}
                                </li>
                              ))}
                            </ul>
                          )}
                          {question.jenis === "essay" &&
                            question.kunci_essay && (
                              <p className="mt-2 text-sm text-slate-500">
                                Panduan penilaian: {question.kunci_essay}
                              </p>
                            )}
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button
                              disabled={
                                results.length > 0 ||
                                working ||
                                question.urutan === 0
                              }
                              onClick={() =>
                                void moveSavedQuestion(question, -1)
                              }
                              size="small"
                              variant="quiet"
                            >
                              Naik
                            </Button>
                            <Button
                              disabled={results.length > 0 || working}
                              onClick={() =>
                                void moveSavedQuestion(question, 1)
                              }
                              size="small"
                              variant="quiet"
                            >
                              Turun
                            </Button>
                            <Button
                              disabled={results.length > 0}
                              onClick={() => openQuestionForm(question)}
                              size="small"
                              variant="secondary"
                            >
                              Edit soal
                            </Button>
                            <Button
                              disabled={results.length > 0}
                              onClick={() => duplicateSavedQuestion(question)}
                              size="small"
                              variant="secondary"
                            >
                              Duplikasi
                            </Button>
                            <Button
                              disabled={results.length > 0 || working}
                              onClick={() => void deleteQuestion(question)}
                              size="small"
                              variant="quiet"
                            >
                              Hapus soal
                            </Button>
                          </div>
                        </article>
                      ))
                    ) : (
                      <p className="text-sm text-slate-500">Belum ada soal.</p>
                    )}
                  </section>
                  <section className="space-y-3 border-t pt-4">
                    <h3 className="font-semibold">Ringkasan nilai</h3>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded border p-3 text-sm">
                        <p className="text-slate-500">Peserta mulai</p>
                        <strong>{results.length}</strong>
                      </div>
                      <div className="rounded border p-3 text-sm">
                        <p className="text-slate-500">Belum mulai</p>
                        <strong>
                          {notStartedCount ?? "Data tidak tersedia"}
                        </strong>
                      </div>
                      <div className="rounded border p-3 text-sm">
                        <p className="text-slate-500">Sudah mengumpulkan</p>
                        <strong>{submittedResults.length}</strong>
                      </div>
                      <div className="rounded border p-3 text-sm">
                        <p className="text-slate-500">Menunggu penilaian</p>
                        <strong>{pendingEssayResults.length}</strong>
                      </div>
                      <div className="rounded border p-3 text-sm">
                        <p className="text-slate-500">Sudah dinilai</p>
                        <strong>{completedResults.length}</strong>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600">
                      Nilai final — rata-rata:{" "}
                      {finalScores.length
                        ? (
                            finalScores.reduce((sum, score) => sum + score, 0) /
                            finalScores.length
                          ).toFixed(2)
                        : "Belum ada"}
                      ; tertinggi:{" "}
                      {finalScores.length ? Math.max(...finalScores) : "—"};
                      terendah:{" "}
                      {finalScores.length ? Math.min(...finalScores) : "—"}.
                      Hanya status selesai dihitung.
                    </p>
                    <h3 className="pt-2 font-semibold">Ranking peserta</h3>
                    <Table
                      caption="Ranking hasil ujian"
                      columns={[
                        {
                          key: "rank",
                          header: "Peringkat",
                          cell: (row) => rankByResult.get(row.id),
                        },
                        {
                          key: "student",
                          header: "Siswa",
                          cell: (row) =>
                            row.siswa?.nama ?? `Siswa #${row.user_id}`,
                        },
                        {
                          key: "nis",
                          header: "NIS",
                          cell: (row) => row.siswa?.nis ?? "—",
                        },
                        {
                          key: "score",
                          header: "Nilai",
                          cell: (row) => `${row.skor}/${row.skor_maks}`,
                        },
                        {
                          key: "status",
                          header: "Status",
                          cell: (row) => row.status,
                        },
                      ]}
                      emptyMessage="Ranking tersedia setelah hasil selesai dinilai."
                      getRowKey={(row) => row.id}
                      rows={rankedResults}
                    />
                  </section>
                  <section className="space-y-3 border-t pt-4">
                    <h3 className="font-semibold">
                      Hasil dan penilaian peserta ({results.length})
                    </h3>
                    {results.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        Belum ada siswa yang memulai ujian.
                      </p>
                    ) : (
                      results.map((result) => (
                        <article
                          className="rounded-lg border border-slate-200 p-3"
                          key={result.id}
                        >
                          <p className="font-medium">
                            {result.siswa?.nama ?? `Siswa #${result.user_id}`}
                            {result.siswa?.nis ? ` · ${result.siswa.nis}` : ""}
                          </p>
                          <p className="text-sm text-slate-600">
                            Status: {result.status} · Nilai saat ini:{" "}
                            {result.skor}/{result.skor_maks}
                            {result.status === "selesai"
                              ? ` · Peringkat ${rankByResult.get(result.id)}`
                              : ""}
                          </p>
                          {result.jawaban?.map((answer) => {
                            const question = examDetail.soal?.find(
                              (item) => item.id === answer.soal_id,
                            );
                            const selectedOption = question?.opsi.find(
                              (option) => option.id === answer.opsi_soal_id,
                            );
                            const key = `${result.id}-${answer.id}`;
                            const values = gradeForm[key] ?? {
                              skor:
                                answer.skor === null ? "" : String(answer.skor),
                              catatan: answer.catatan ?? "",
                            };
                            return (
                              <div
                                className="mt-3 rounded bg-slate-50 p-3"
                                key={answer.id}
                              >
                                <p className="text-sm font-medium">
                                  {question?.urutan !== undefined
                                    ? `${question.urutan + 1}. `
                                    : ""}
                                  {question?.soal ?? `Soal #${answer.soal_id}`}
                                </p>
                                {question?.jenis === "pilihan_ganda" ? (
                                  <p className="mt-1 text-sm">
                                    Jawaban:{" "}
                                    {selectedOption
                                      ? `${selectedOption.label}. ${selectedOption.teks}`
                                      : "Belum dijawab"}
                                    {answer.is_benar === true
                                      ? " · Benar"
                                      : answer.is_benar === false
                                        ? " · Salah"
                                        : ""}
                                  </p>
                                ) : (
                                  <>
                                    <p className="mt-1 whitespace-pre-wrap text-sm">
                                      {answer.jawaban_essay ||
                                        "Tidak ada jawaban."}
                                    </p>
                                    {answer.skor === null ? (
                                      <div className="mt-2 grid gap-2 sm:grid-cols-[8rem_1fr_auto]">
                                        <Input
                                          id={`essay-score-${key}`}
                                          label={`Nilai (maks. ${question?.bobot ?? "—"})`}
                                          max={question?.bobot}
                                          min={0}
                                          onChange={(event) =>
                                            setGradeForm((current) => ({
                                              ...current,
                                              [key]: {
                                                ...values,
                                                skor: event.target.value,
                                              },
                                            }))
                                          }
                                          type="number"
                                          value={values.skor}
                                        />
                                        <Input
                                          id={`essay-note-${key}`}
                                          label="Catatan"
                                          onChange={(event) =>
                                            setGradeForm((current) => ({
                                              ...current,
                                              [key]: {
                                                ...values,
                                                catatan: event.target.value,
                                              },
                                            }))
                                          }
                                          value={values.catatan}
                                        />
                                        <Button
                                          className="self-end"
                                          disabled={
                                            working ||
                                            !values.skor ||
                                            Number(values.skor) >
                                              (question?.bobot ?? 0)
                                          }
                                          onClick={() =>
                                            void gradeEssay(
                                              result,
                                              answer.id,
                                              answer.soal_id,
                                            )
                                          }
                                          size="small"
                                        >
                                          Nilai esai
                                        </Button>
                                      </div>
                                    ) : (
                                      <p className="mt-2 text-xs text-slate-600">
                                        Nilai {answer.skor}
                                        {answer.catatan
                                          ? ` · ${answer.catatan}`
                                          : ""}
                                      </p>
                                    )}
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </article>
                      ))
                    )}
                  </section>
                </>
              ) : (
                <>
                  <section className="space-y-4 border-t pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-semibold">Soal ujian</h3>
                      {attempt && (
                        <p className="text-sm text-slate-600">
                          Terjawab{" "}
                          {examDetail.soal?.filter((question) =>
                            question.jenis === "pilihan_ganda"
                              ? Boolean(answerValues[question.id]?.opsi_soal_id)
                              : Boolean(
                                  answerValues[
                                    question.id
                                  ]?.jawaban_essay.trim(),
                                ),
                          ).length ?? 0}{" "}
                          dari {examDetail.soal?.length ?? 0}
                        </p>
                      )}
                    </div>
                    {attempt && (
                      <nav
                        aria-label="Navigasi soal"
                        className="flex flex-wrap gap-2"
                      >
                        {examDetail.soal?.map((question, index) => {
                          const values = answerValues[question.id];
                          const answered =
                            question.jenis === "pilihan_ganda"
                              ? Boolean(values?.opsi_soal_id)
                              : Boolean(values?.jawaban_essay.trim());
                          return (
                            <Button
                              aria-current={
                                studentQuestionIndex === index
                                  ? "step"
                                  : undefined
                              }
                              key={question.id}
                              onClick={() => setStudentQuestionIndex(index)}
                              size="small"
                              type="button"
                              variant={
                                studentQuestionIndex === index
                                  ? "primary"
                                  : answered
                                    ? "secondary"
                                    : "quiet"
                              }
                            >
                              {index + 1}
                              {answered ? " ✓" : " ·"}
                            </Button>
                          );
                        })}
                      </nav>
                    )}
                    {(() => {
                      const questions = examDetail.soal ?? [];
                      const index = Math.min(
                        studentQuestionIndex,
                        Math.max(questions.length - 1, 0),
                      );
                      const question = questions[index];
                      if (!question)
                        return (
                          <p className="text-sm text-slate-500">
                            Belum ada soal.
                          </p>
                        );
                      const values = answerValues[question.id] ?? {
                        opsi_soal_id: "",
                        jawaban_essay: "",
                      };
                      return (
                        <article className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
                          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-800">
                              Soal {index + 1} dari {questions.length}
                            </p>
                            <p className="text-xs text-slate-500">
                              {question.jenis === "pilihan_ganda"
                                ? "Pilihan ganda"
                                : "Esai"}{" "}
                              · {question.bobot} poin
                            </p>
                          </div>
                          <p className="whitespace-pre-wrap text-base leading-7 text-slate-900">
                            {question.soal}
                          </p>
                          {question.jenis === "pilihan_ganda" ? (
                            <div className="mt-5 space-y-3">
                              {question.opsi.map((option: OpsiSoal) => (
                                <label
                                  className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm hover:bg-slate-50"
                                  key={option.id}
                                >
                                  <input
                                    checked={
                                      values.opsi_soal_id === String(option.id)
                                    }
                                    className="mt-1"
                                    disabled={!attempt}
                                    name={`question-${question.id}`}
                                    onChange={() => {
                                      const updated = {
                                        ...values,
                                        opsi_soal_id: String(option.id),
                                      };
                                      setAnswerValues((current) => ({
                                        ...current,
                                        [question.id]: updated,
                                      }));
                                      queueAnswerSave(question, updated);
                                    }}
                                    type="radio"
                                  />
                                  <span>
                                    <strong className="mr-2">
                                      {option.label}.
                                    </strong>
                                    {option.teks}
                                  </span>
                                </label>
                              ))}
                            </div>
                          ) : (
                            <textarea
                              className="mt-5 block min-h-48 w-full rounded-lg border border-slate-300 p-4 text-sm leading-6 disabled:bg-slate-50"
                              disabled={!attempt}
                              onChange={(event) => {
                                const updated = {
                                  ...values,
                                  jawaban_essay: event.target.value,
                                };
                                setAnswerValues((current) => ({
                                  ...current,
                                  [question.id]: updated,
                                }));
                                queueAnswerSave(question, updated);
                              }}
                              placeholder="Tulis jawaban esai"
                              value={values.jawaban_essay}
                            />
                          )}
                          {attempt && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                              <span
                                aria-live="polite"
                                className="text-xs text-slate-600"
                              >
                                Status jawaban:{" "}
                                {answerSaveStatus[question.id] ??
                                  "Belum dijawab"}
                              </span>
                              <Button
                                disabled={
                                  working ||
                                  (question.jenis === "pilihan_ganda"
                                    ? !values.opsi_soal_id
                                    : !values.jawaban_essay.trim())
                                }
                                onClick={() => void saveAnswer(question)}
                                size="small"
                                variant="secondary"
                              >
                                Simpan sekarang
                              </Button>
                            </div>
                          )}
                        </article>
                      );
                    })()}
                    {attempt && (
                      <div className="flex items-center justify-between gap-3">
                        <Button
                          disabled={studentQuestionIndex === 0}
                          onClick={() =>
                            setStudentQuestionIndex((index) =>
                              Math.max(index - 1, 0),
                            )
                          }
                          type="button"
                          variant="secondary"
                        >
                          Sebelumnya
                        </Button>
                        <Button
                          disabled={
                            studentQuestionIndex >=
                            (examDetail.soal?.length ?? 1) - 1
                          }
                          onClick={() =>
                            setStudentQuestionIndex((index) =>
                              Math.min(
                                index + 1,
                                (examDetail.soal?.length ?? 1) - 1,
                              ),
                            )
                          }
                          type="button"
                          variant="secondary"
                        >
                          Selanjutnya
                        </Button>
                      </div>
                    )}
                  </section>
                  {resultNotice && (
                    <p className="rounded bg-amber-50 p-3 text-sm text-amber-800">
                      {resultNotice}
                    </p>
                  )}
                  {attempt ? (
                    <div className="flex flex-wrap items-center gap-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
                      <span>
                        Ujian dimulai {formatExamDate(attempt.mulai_at)}. Batas
                        waktu: {formatExamDate(attempt.batas_waktu)}
                        {remainingSeconds !== null && (
                          <strong className="ml-2">
                            Sisa {Math.floor(remainingSeconds / 60)}:
                            {String(remainingSeconds % 60).padStart(2, "0")}
                          </strong>
                        )}
                      </span>
                      <Button
                        disabled={working}
                        onClick={() => void finishExam()}
                        size="small"
                      >
                        Kumpulkan ujian
                      </Button>
                    </div>
                  ) : myResult ? (
                    <div className="space-y-3 rounded-lg bg-slate-50 p-3 text-sm">
                      <div>
                        <p>Status hasil: {myResult.status === "menunggu_penilaian" ? "Menunggu penilaian esai" : myResult.status === "selesai" ? "Selesai dinilai" : "Berlangsung"}</p>
                        {myResult.status === "selesai" && <p>Nilai akhir: {myResult.skor}/{myResult.skor_maks}</p>}
                      </div>
                      {myResult.jawaban?.map((answer) => {
                        const question = examDetail.soal?.find(
                          (item) => item.id === answer.soal_id,
                        );
                        const option = question?.opsi.find(
                          (item) => item.id === answer.opsi_soal_id,
                        );
                        return (
                          <div className="border-t pt-2" key={answer.id}>
                            <p className="font-medium">
                              {question?.soal ?? `Soal #${answer.soal_id}`}
                            </p>
                            <p>
                              {question?.jenis === "pilihan_ganda"
                                ? `Jawaban: ${option ? `${option.label}. ${option.teks}` : "Belum dijawab"}`
                                : `Jawaban: ${answer.jawaban_essay || "Tidak ada jawaban."}`}
                            </p>
                            {myResult.status === "selesai" && answer.skor !== null && (
                              <p>
                                Nilai soal: {answer.skor}
                                {answer.catatan
                                  ? ` · Catatan Guru: ${answer.catatan}`
                                  : ""}
                                {answer.is_benar === true
                                  ? " · Benar"
                                  : answer.is_benar === false
                                    ? " · Salah"
                                    : ""}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : resultNotice ? (
                    <p className="rounded bg-slate-50 p-3 text-sm text-slate-600">
                      Ujian sudah selesai. Tombol mulai dinonaktifkan karena
                      backend menyembunyikan hasil untuk ujian ini.
                    </p>
                  ) : (
                    <Button
                      disabled={
                        working ||
                        !examDetail.is_published ||
                        !examDetail.soal?.length
                      }
                      onClick={() => void startExam()}
                    >
                      {working ? "Memproses…" : "Mulai ujian"}
                    </Button>
                  )}
                </>
              )}
            </div>
          )
        )}
      </Modal>

      <Modal
        description={
          editingQuestion
            ? "Ubah isi soal sesuai endpoint update."
            : "Susun dan simpan beberapa soal dalam satu workspace. Setiap request mengikuti endpoint soal Laravel."
        }
        footer={
          <>
            <Button
              disabled={working}
              onClick={() => setIsQuestionFormOpen(false)}
              variant="secondary"
            >
              Tutup
            </Button>
            <Button
              disabled={
                working || (!editingQuestion && questionDrafts.length === 0)
              }
              form="question-form"
              type="submit"
            >
              {working
                ? "Menyimpan…"
                : editingQuestion
                  ? "Simpan perubahan"
                  : `Simpan ${questionDrafts.length} soal`}
            </Button>
          </>
        }
        isOpen={isQuestionFormOpen}
        onClose={() => {
          if (!working) setIsQuestionFormOpen(false);
        }}
        size="xl"
        title={editingQuestion ? "Edit soal" : "Workspace soal"}
      >
        <form className="space-y-4" id="question-form" onSubmit={saveQuestion}>
          {editingQuestion ? (
            <>
              <label
                className="block text-sm font-medium"
                htmlFor="question-kind"
              >
                Jenis soal
                <select
                  className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 px-3"
                  disabled
                  id="question-kind"
                  value={questionForm.jenis}
                >
                  <option value="pilihan_ganda">Pilihan ganda</option>
                  <option value="essay">Essay</option>
                </select>
              </label>
              <label
                className="block text-sm font-medium"
                htmlFor="question-text"
              >
                Pertanyaan
                <textarea
                  className="mt-1 block min-h-24 w-full rounded-md border border-slate-300 p-3"
                  id="question-text"
                  onChange={(event) =>
                    setQuestionForm({
                      ...questionForm,
                      soal: event.target.value,
                    })
                  }
                  required
                  value={questionForm.soal}
                />
              </label>
              <Input
                id="question-score"
                label="Bobot"
                max={1000}
                min={1}
                onChange={(event) =>
                  setQuestionForm({
                    ...questionForm,
                    bobot: event.target.value,
                  })
                }
                required
                type="number"
                value={questionForm.bobot}
              />
              <Input
                id="question-order"
                label="Urutan"
                max={65535}
                min={0}
                onChange={(event) =>
                  setQuestionForm({
                    ...questionForm,
                    urutan: event.target.value,
                  })
                }
                required
                type="number"
                value={questionForm.urutan}
              />
              {questionForm.jenis === "essay" ? (
                <label
                  className="block text-sm font-medium"
                  htmlFor="question-key"
                >
                  Kunci essay (opsional)
                  <textarea
                    className="mt-1 block min-h-20 w-full rounded-md border border-slate-300 p-3"
                    id="question-key"
                    onChange={(event) =>
                      setQuestionForm({
                        ...questionForm,
                        kunci_essay: event.target.value,
                      })
                    }
                    value={questionForm.kunci_essay}
                  />
                </label>
              ) : (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">Opsi (2–5)</h3>
                    <Button
                      disabled={options.length >= 5}
                      onClick={() =>
                        setOptions([
                          ...options,
                          {
                            label:
                              ["A", "B", "C", "D", "E"].find(
                                (label) =>
                                  !options.some(
                                    (option) => option.label === label,
                                  ),
                              ) ?? `O${options.length + 1}`,
                            teks: "",
                            is_correct: false,
                          },
                        ])
                      }
                      size="small"
                      type="button"
                      variant="secondary"
                    >
                      Tambah opsi
                    </Button>
                  </div>
                  {options.map((option, index) => (
                    <div
                      className="grid grid-cols-[3rem_1fr_auto] items-end gap-2"
                      key={`${index}-${option.label}`}
                    >
                      <Input
                        id={`option-label-${index}`}
                        label="Label"
                        maxLength={5}
                        onChange={(event) =>
                          setOptions(
                            options.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, label: event.target.value }
                                : item,
                            ),
                          )
                        }
                        required
                        value={option.label}
                      />
                      <Input
                        id={`option-text-${index}`}
                        label={`Opsi ${option.label}`}
                        onChange={(event) =>
                          setOptions(
                            options.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, teks: event.target.value }
                                : item,
                            ),
                          )
                        }
                        required
                        value={option.teks}
                      />
                      <label className="flex min-h-10 items-center gap-1 text-xs">
                        <input
                          checked={option.is_correct}
                          name="correct-option"
                          onChange={() =>
                            setOptions(
                              options.map((item, itemIndex) => ({
                                ...item,
                                is_correct: itemIndex === index,
                              })),
                            )
                          }
                          type="radio"
                        />
                        Benar
                      </label>
                      {options.length > 2 && (
                        <Button
                          className="col-span-3 justify-self-end"
                          onClick={() =>
                            setOptions(
                              options.filter(
                                (_, itemIndex) => itemIndex !== index,
                              ),
                            )
                          }
                          size="small"
                          type="button"
                          variant="quiet"
                        >
                          Hapus opsi
                        </Button>
                      )}
                    </div>
                  ))}
                </section>
              )}
              {error && (
                <p className="text-sm text-red-700" role="alert">
                  {error}
                </p>
              )}
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={working}
                  onClick={() => addQuestionDraft("pilihan_ganda")}
                  size="small"
                  type="button"
                  variant="secondary"
                >
                  Tambah pilihan ganda
                </Button>
                <Button
                  disabled={working}
                  onClick={() => addQuestionDraft("essay")}
                  size="small"
                  type="button"
                  variant="secondary"
                >
                  Tambah esai
                </Button>
              </div>
              <p className="text-xs text-slate-600">
                {
                  questionDrafts.filter(
                    (draft) => draft.jenis === "pilihan_ganda",
                  ).length
                }{" "}
                pilihan ganda ·{" "}
                {
                  questionDrafts.filter((draft) => draft.jenis === "essay")
                    .length
                }{" "}
                esai belum tersimpan.
              </p>
              {questionDrafts.length > 0 && (
                <>
                  <nav
                    aria-label="Navigasi soal belum disimpan"
                    className="flex flex-wrap gap-2"
                  >
                    {questionDrafts.map((draft, index) => (
                      <Button
                        aria-current={draftIndex === index ? "step" : undefined}
                        key={draft.key}
                        onClick={() => setDraftIndex(index)}
                        size="small"
                        variant={draftIndex === index ? "primary" : "secondary"}
                        type="button"
                      >
                        {index + 1}
                        {draftError[draft.key]
                          ? " · Perlu diperbaiki"
                          : !isQuestionDraftComplete(draft)
                            ? " · Belum lengkap"
                            : ""}
                      </Button>
                    ))}
                  </nav>
                  {(() => {
                    const draft = questionDrafts[draftIndex];
                    if (!draft) return null;
                    const updateDraft = (change: Partial<QuestionDraft>) => {
                      setQuestionDrafts((current) =>
                        current.map((item, index) =>
                          index === draftIndex ? { ...item, ...change } : item,
                        ),
                      );
                      setDraftError((current) => {
                        const next = { ...current };
                        delete next[draft.key];
                        return next;
                      });
                    };
                    return (
                      <section className="space-y-4 rounded border border-slate-200 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-semibold">
                            Soal {draftIndex + 1} dari {questionDrafts.length}
                          </h3>
                          <div className="flex gap-1">
                            <Button
                              disabled={
                                working ||
                                Boolean(uncertainDrafts[draft.key]) ||
                                draftIndex === 0
                              }
                              onClick={() => moveQuestionDraft(draftIndex, -1)}
                              size="small"
                              type="button"
                              variant="quiet"
                            >
                              Naik
                            </Button>
                            <Button
                              disabled={
                                working ||
                                Boolean(uncertainDrafts[draft.key]) ||
                                draftIndex === questionDrafts.length - 1
                              }
                              onClick={() => moveQuestionDraft(draftIndex, 1)}
                              size="small"
                              type="button"
                              variant="quiet"
                            >
                              Turun
                            </Button>
                            <Button
                              disabled={
                                working || Boolean(uncertainDrafts[draft.key])
                              }
                              onClick={() => duplicateQuestionDraft(draftIndex)}
                              size="small"
                              type="button"
                              variant="secondary"
                            >
                              Duplikasi
                            </Button>
                            <Button
                              disabled={
                                working || Boolean(uncertainDrafts[draft.key])
                              }
                              onClick={async () => {
                                if (!(await confirm({
                                  title: "Hapus draft soal?",
                                  message: `Draft soal ${draftIndex + 1} akan dihapus.`,
                                  confirmLabel: "Hapus draft",
                                  tone: "danger",
                                })))
                                  return;
                                setQuestionDrafts((current) =>
                                  current.filter(
                                    (_, index) => index !== draftIndex,
                                  ),
                                );
                                setDraftIndex((current) =>
                                  Math.max(
                                    0,
                                    Math.min(
                                      current,
                                      questionDrafts.length - 2,
                                    ),
                                  ),
                                );
                              }}
                              size="small"
                              type="button"
                              variant="quiet"
                            >
                              Hapus
                            </Button>
                          </div>
                        </div>
                        <label
                          className="block text-sm font-medium"
                          htmlFor="draft-kind"
                        >
                          Jenis soal
                          <select
                            className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 px-3"
                            disabled={Boolean(uncertainDrafts[draft.key])}
                            id="draft-kind"
                            onChange={(event) => {
                              const jenis = event.target
                                .value as QuestionForm["jenis"];
                              updateDraft({
                                jenis,
                                options:
                                  jenis === "pilihan_ganda"
                                    ? blankOptions()
                                    : draft.options,
                                kunci_essay:
                                  jenis === "essay" ? draft.kunci_essay : "",
                              });
                            }}
                            value={draft.jenis}
                          >
                            <option value="pilihan_ganda">Pilihan ganda</option>
                            <option value="essay">Esai</option>
                          </select>
                        </label>
                        <label
                          className="block text-sm font-medium"
                          htmlFor="draft-question"
                        >
                          Pertanyaan
                          <textarea
                            className="mt-1 block min-h-28 w-full rounded-md border border-slate-300 p-3 disabled:bg-slate-50"
                            disabled={Boolean(uncertainDrafts[draft.key])}
                            id="draft-question"
                            onChange={(event) =>
                              updateDraft({ soal: event.target.value })
                            }
                            value={draft.soal}
                          />
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Input
                            disabled={Boolean(uncertainDrafts[draft.key])}
                            id="draft-score"
                            label="Bobot (1–1000)"
                            max={1000}
                            min={1}
                            onChange={(event) =>
                              updateDraft({ bobot: event.target.value })
                            }
                            type="number"
                            value={draft.bobot}
                          />
                          <Input
                            disabled={Boolean(uncertainDrafts[draft.key])}
                            id="draft-order"
                            label="Urutan"
                            max={65535}
                            min={0}
                            onChange={(event) =>
                              updateDraft({ urutan: event.target.value })
                            }
                            type="number"
                            value={draft.urutan}
                          />
                        </div>
                        {draft.jenis === "essay" ? (
                          <label
                            className="block text-sm font-medium"
                            htmlFor="draft-key"
                          >
                            Kunci/panduan penilaian (opsional)
                            <textarea
                              className="mt-1 block min-h-20 w-full rounded-md border border-slate-300 p-3 disabled:bg-slate-50"
                              disabled={Boolean(uncertainDrafts[draft.key])}
                              id="draft-key"
                              onChange={(event) =>
                                updateDraft({ kunci_essay: event.target.value })
                              }
                              value={draft.kunci_essay}
                            />
                          </label>
                        ) : (
                          <section className="space-y-3">
                            <div className="flex items-center justify-between">
                              <h4 className="font-medium">
                                Opsi (2–5), pilih satu kunci
                              </h4>
                              <Button
                                disabled={
                                  Boolean(uncertainDrafts[draft.key]) ||
                                  draft.options.length >= 5
                                }
                                onClick={() =>
                                  updateDraft({
                                    options: [
                                      ...draft.options,
                                      {
                                        label:
                                          ["A", "B", "C", "D", "E"].find(
                                            (label) =>
                                              !draft.options.some(
                                                (option) =>
                                                  option.label === label,
                                              ),
                                          ) ?? `O${draft.options.length + 1}`,
                                        teks: "",
                                        is_correct: false,
                                      },
                                    ],
                                  })
                                }
                                size="small"
                                type="button"
                                variant="secondary"
                              >
                                Tambah opsi
                              </Button>
                            </div>
                            {draft.options.map((option, index) => (
                              <div
                                className="grid grid-cols-[3rem_1fr_auto] items-end gap-2"
                                key={`${draft.key}-${index}`}
                              >
                                <Input
                                  disabled={Boolean(uncertainDrafts[draft.key])}
                                  id={`draft-option-label-${index}`}
                                  label="Label"
                                  maxLength={5}
                                  onChange={(event) =>
                                    updateDraft({
                                      options: draft.options.map(
                                        (item, itemIndex) =>
                                          itemIndex === index
                                            ? {
                                                ...item,
                                                label: event.target.value,
                                              }
                                            : item,
                                      ),
                                    })
                                  }
                                  value={option.label}
                                />
                                <Input
                                  disabled={Boolean(uncertainDrafts[draft.key])}
                                  id={`draft-option-text-${index}`}
                                  label={`Opsi ${option.label}`}
                                  onChange={(event) =>
                                    updateDraft({
                                      options: draft.options.map(
                                        (item, itemIndex) =>
                                          itemIndex === index
                                            ? {
                                                ...item,
                                                teks: event.target.value,
                                              }
                                            : item,
                                      ),
                                    })
                                  }
                                  value={option.teks}
                                />
                                <label className="flex min-h-10 items-center gap-1 text-xs">
                                  <input
                                    checked={option.is_correct}
                                    disabled={Boolean(
                                      uncertainDrafts[draft.key],
                                    )}
                                    name={`correct-${draft.key}`}
                                    onChange={() =>
                                      updateDraft({
                                        options: draft.options.map(
                                          (item, itemIndex) => ({
                                            ...item,
                                            is_correct: itemIndex === index,
                                          }),
                                        ),
                                      })
                                    }
                                    type="radio"
                                  />
                                  Benar
                                </label>
                                {draft.options.length > 2 && (
                                  <Button
                                    className="col-span-3 justify-self-end"
                                    disabled={Boolean(
                                      uncertainDrafts[draft.key],
                                    )}
                                    onClick={() =>
                                      updateDraft({
                                        options: draft.options.filter(
                                          (_, itemIndex) => itemIndex !== index,
                                        ),
                                      })
                                    }
                                    size="small"
                                    type="button"
                                    variant="quiet"
                                  >
                                    Hapus opsi
                                  </Button>
                                )}
                              </div>
                            ))}
                          </section>
                        )}
                        {draftError[draft.key] && (
                          <div className="space-y-2">
                            <p className="text-sm text-red-700" role="alert">
                              {draftError[draft.key]}
                            </p>
                            {uncertainDrafts[draft.key] && (
                              <Button
                                disabled={Boolean(reconcilingDraft)}
                                onClick={() =>
                                  void reconcileQuestionDraft(draft)
                                }
                                size="small"
                                type="button"
                                variant="secondary"
                              >
                                {reconcilingDraft === draft.key
                                  ? "Memeriksa server…"
                                  : "Rekonsiliasi dengan server"}
                              </Button>
                            )}
                          </div>
                        )}
                        <div className="flex justify-between gap-2">
                          <Button
                            disabled={working || draftIndex === 0}
                            onClick={() => setDraftIndex((index) => index - 1)}
                            size="small"
                            type="button"
                            variant="secondary"
                          >
                            Soal sebelumnya
                          </Button>
                          <Button
                            disabled={
                              working ||
                              draftIndex === questionDrafts.length - 1
                            }
                            onClick={() => setDraftIndex((index) => index + 1)}
                            size="small"
                            type="button"
                            variant="secondary"
                          >
                            Soal berikutnya
                          </Button>
                        </div>
                      </section>
                    );
                  })()}
                </>
              )}
              {draftReport && (
                <p
                  aria-live="polite"
                  className="rounded bg-slate-50 p-3 text-sm text-slate-700"
                >
                  {draftReport}
                </p>
              )}
            </>
          )}
        </form>
      </Modal>
    </div>
  );
}
