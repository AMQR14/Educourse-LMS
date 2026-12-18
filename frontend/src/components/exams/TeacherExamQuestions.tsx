"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { apiRequest } from "@/lib/api";
import type { ApiItem, ApiList, Kelas, SoalUjian, Ujian } from "@/lib/lms";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { LoadingSkeleton, SkeletonBlock } from "@/components/ui/Skeleton";
import { useConfirm } from "@/components/ui/ConfirmDialogProvider";
import Input from "@/components/ui/Input";
import { BackButton } from "@/components/ui/BackLink";
import SelectField from "@/components/ui/SelectField";

const ImportQuestionsExcel = dynamic(
  () => import("@/components/exams/ImportQuestionsExcel"),
);

type QuestionKind = "pilihan_ganda" | "essay";
type OptionDraft = { label: string; teks: string; is_correct: boolean };
type QuestionDraft = {
  soal: string;
  jenis: QuestionKind;
  bobot: string;
  urutan: string;
  kunci_essay: string;
};

const emptyQuestion = (urutan: number): QuestionDraft => ({
  soal: "",
  jenis: "pilihan_ganda",
  bobot: "1",
  urutan: String(urutan),
  kunci_essay: "",
});
const emptyOptions = (): OptionDraft[] => [
  { label: "A", teks: "", is_correct: true },
  { label: "B", teks: "", is_correct: false },
];
const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "Permintaan soal gagal.";

export default function TeacherExamQuestions({ examId }: { examId: number }) {
  const confirm = useConfirm();
  const router = useRouter();
  const [exam, setExam] = useState<Ujian | null>(null);
  const [className, setClassName] = useState("");
  const [question, setQuestion] = useState<QuestionDraft>(emptyQuestion(0));
  const [options, setOptions] = useState<OptionDraft[]>(emptyOptions());
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [importing, setImporting] = useState(false);
  const [questionViewMode, setQuestionViewMode] = useState<"list" | "navigation">("list");
  const [activeQuestionId, setActiveQuestionId] = useState<number | null>(null);
  const [reviewedQuestionIds, setReviewedQuestionIds] = useState<Set<number>>(() => new Set());

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [examResponse, classesResponse] = await Promise.all([
        apiRequest<ApiItem<Ujian>>(`/ujian/${examId}`),
        apiRequest<ApiList<Kelas>>("/kelas"),
      ]);
      const currentExam = {
        ...examResponse.data,
        soal: [...(examResponse.data.soal ?? [])].sort(
          (a, b) => a.urutan - b.urutan,
        ),
      };
      setExam(currentExam);
      setClassName(
        classesResponse.data.find((kelas) => kelas.id === currentExam.kelas_id)
          ?.nama ?? "Kelas",
      );
      setQuestion(
        emptyQuestion(
          Math.max(
            0,
            ...(currentExam.soal ?? []).map((item) => item.urutan + 1),
          ),
        ),
      );
    } catch (loadError) {
      setError(messageOf(loadError));
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    void load();
  }, [load]);

  const orderedQuestions = exam?.soal ?? [];
  const canEdit = !exam?.is_published;
  const activeQuestionIndex = Math.max(0, orderedQuestions.findIndex((item) => item.id === activeQuestionId));
  const activeQuestion = orderedQuestions[activeQuestionIndex];

  function openQuestion(index: number) {
    const item = orderedQuestions[index];
    if (!item) return;
    setActiveQuestionId(item.id);
  }

  function editQuestion(item: SoalUjian) {
    setActiveQuestionId(item.id);
    setEditingId(item.id);
    setQuestion({
      soal: item.soal,
      jenis: item.jenis,
      bobot: String(item.bobot),
      urutan: String(item.urutan),
      kunci_essay: item.kunci_essay ?? "",
    });
    setOptions(
      item.opsi.map((option) => ({
        label: option.label,
        teks: option.teks,
        is_correct: Boolean(option.is_correct),
      })),
    );
    setError("");
    setNotice("");
  }

  function resetForm() {
    setEditingId(null);
    setQuestion(
      emptyQuestion(
        Math.max(0, ...orderedQuestions.map((item) => item.urutan + 1)),
      ),
    );
    setOptions(emptyOptions());
  }

  async function saveQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!exam || saving) return;
    const bobot = Number(question.bobot);
    const urutan = Number(question.urutan);
    if (
      !question.soal.trim() ||
      !Number.isInteger(bobot) ||
      bobot < 1 ||
      bobot > 1000 ||
      !Number.isInteger(urutan) ||
      urutan < 0 ||
      urutan > 65535
    ) {
      setError(
        "Isi pertanyaan, bobot 1–1000, dan urutan bilangan bulat 0–65535 dengan benar.",
      );
      return;
    }
    if (
      question.jenis === "pilihan_ganda" &&
      (options.length < 2 ||
        options.length > 5 ||
        options.some((option) => !option.label.trim() || !option.teks.trim()) ||
        options.filter((option) => option.is_correct).length !== 1)
    ) {
      setError(
        "Pilihan ganda membutuhkan 2–5 opsi lengkap dan tepat satu jawaban benar.",
      );
      return;
    }
    setSaving(true);
    setError("");
    const body =
      question.jenis === "pilihan_ganda"
        ? {
            soal: question.soal.trim(),
            jenis: question.jenis,
            bobot,
            urutan,
            opsi: options,
          }
        : {
            soal: question.soal.trim(),
            jenis: question.jenis,
            bobot,
            urutan,
            kunci_essay: question.kunci_essay.trim() || null,
          };
    try {
      if (editingId) {
        const { jenis: _jenis, ...updateBody } = body;
        await apiRequest<ApiItem<SoalUjian>>(
          `/ujian/${exam.id}/soal/${editingId}`,
          { method: "PUT", body: updateBody },
        );
        setNotice("Soal berhasil diperbarui.");
      } else {
        await apiRequest<ApiItem<SoalUjian>>(`/ujian/${exam.id}/soal`, {
          method: "POST",
          body,
        });
        setNotice("Soal berhasil ditambahkan.");
      }
      resetForm();
      await load();
    } catch (saveError) {
      setError(messageOf(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function deleteQuestion(item: SoalUjian) {
    if (
      !exam ||
      !(await confirm({
        title: "Hapus soal?",
        message: `Soal ${item.urutan + 1} akan dihapus dari ujian.`,
        confirmLabel: "Hapus soal",
        tone: "danger",
      }))
    )
      return;
    setError("");
    try {
      await apiRequest<{ message: string }>(
        `/ujian/${exam.id}/soal/${item.id}`,
        { method: "DELETE" },
      );
      const removedIndex = orderedQuestions.findIndex((questionItem) => questionItem.id === item.id);
      if (activeQuestionId === item.id) {
        const nextQuestion = orderedQuestions[removedIndex + 1] ?? orderedQuestions[removedIndex - 1];
        setActiveQuestionId(nextQuestion?.id ?? null);
      }
      setReviewedQuestionIds((current) => {
        const next = new Set(current);
        next.delete(item.id);
        return next;
      });
      setNotice("Soal berhasil dihapus.");
      await load();
    } catch (deleteError) {
      setError(messageOf(deleteError));
    }
  }

  async function publish() {
    if (!exam || saving) return;
    if (!orderedQuestions.length) {
      setError("Tambahkan minimal satu soal sebelum mulai ujian.");
      return;
    }
    if (!(await confirm({
      title: "Mulai ujian?",
      message: `Ujian “${exam.judul}” akan dipublikasikan dan dapat dilihat siswa sesuai jadwal.`,
      confirmLabel: "Mulai ujian",
    })))
      return;
    setSaving(true);
    setError("");
    try {
      await apiRequest<ApiItem<Ujian>>(`/ujian/${exam.id}`, {
        method: "PUT",
        body: {
          judul: exam.judul,
          text: exam.text,
          waktu_mulai: exam.waktu_mulai,
          waktu_selesai: exam.waktu_selesai,
          durasi_menit: exam.durasi_menit,
          acak_soal: exam.acak_soal,
          tampilkan_hasil: exam.tampilkan_hasil,
          is_published: true,
        },
      });
      router.push("/guru/ujian");
    } catch (publishError) {
      setError(messageOf(publishError));
    } finally {
      setSaving(false);
    }
  }

  async function saveOrder(item: SoalUjian, value: string) {
    if (!exam) return;
    const urutan = Number(value);
    if (!Number.isInteger(urutan) || urutan < 0 || urutan > 65535) return;
    setError("");
    try {
      await apiRequest<ApiItem<SoalUjian>>(
        `/ujian/${exam.id}/soal/${item.id}`,
        { method: "PUT", body: { urutan } },
      );
      await load();
    } catch (orderError) {
      setError(messageOf(orderError));
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            {className} · {exam?.is_published ? "Dipublikasikan" : "Draft"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">
            {exam?.judul ?? "Kelola soal"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tambahkan dan susun soal. Setiap soal disimpan langsung ke ujian.
          </p>
        </div>
        <BackButton onClick={() => router.push("/guru/ujian")}>Kembali ke kelola ujian</BackButton>
      </div>
      {error && (
        <p
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
          role="status"
        >
          {notice}
        </p>
      )}
      {loading ? (
        <Card title="Soal ujian">
          <LoadingSkeleton className="space-y-4" label="Memuat soal ujian">
            {Array.from({ length: 3 }, (_, index) => (
              <div className="rounded-lg border border-slate-200 p-4" key={index}>
                <SkeletonBlock className="h-5 w-2/3" />
                <SkeletonBlock className="mt-4 h-3.5 w-full" />
                <SkeletonBlock className="mt-2 h-3.5 w-4/5" />
              </div>
            ))}
          </LoadingSkeleton>
        </Card>
      ) : (
        exam && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div aria-label="Mode tampilan soal" className="inline-flex rounded-full border border-slate-200 bg-white p-1" role="group">
                <Button aria-pressed={questionViewMode === "list"} onClick={() => setQuestionViewMode("list")} size="small" variant={questionViewMode === "list" ? "primary" : "quiet"}>Daftar Soal</Button>
                <Button aria-pressed={questionViewMode === "navigation"} onClick={() => setQuestionViewMode("navigation")} size="small" variant={questionViewMode === "navigation" ? "primary" : "quiet"}>Navigasi Soal</Button>
              </div>
              {canEdit && !importing && <Button onClick={() => setImporting(true)} variant="secondary">Import Soal Excel</Button>}
            </div>
            {importing && <ImportQuestionsExcel examId={exam.id} startOrder={Math.max(-1, ...orderedQuestions.map((item) => item.urutan)) + 1} onCancel={() => setImporting(false)} onImported={async () => { await load(); }} />}
            {questionViewMode === "list" ? (
            <Card
              title={`Daftar soal (${orderedQuestions.length})`}
              description="Gunakan urutan untuk menentukan posisi soal. Perubahan disimpan per soal melalui API."
            >
              {orderedQuestions.length ? (
                <ol className="divide-y divide-slate-200">
                  {orderedQuestions.map((item, index) => (
                    <li
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                      key={item.id}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-900">
                          {index + 1}. {item.soal}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.jenis === "pilihan_ganda"
                            ? "Pilihan ganda"
                            : "Esai"}{" "}
                          · {item.bobot} poin
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {canEdit && (
                          <Input
                            aria-label={`Urutan soal ${index + 1}`}
                            className="w-20"
                            id={`question-order-${item.id}`}
                            label="Urutan"
                            min={0}
                            onBlur={(event) => {
                              if (event.target.value !== String(item.urutan))
                                void saveOrder(item, event.target.value);
                            }}
                            type="number"
                            defaultValue={item.urutan}
                          />
                        )}
                        <Button
                          disabled={!canEdit || saving}
                          onClick={() => editQuestion(item)}
                          size="small"
                          variant="secondary"
                        >
                          Edit
                        </Button>
                        <Button
                          disabled={!canEdit || saving}
                          onClick={() => void deleteQuestion(item)}
                          size="small"
                          variant="quiet"
                        >
                          Hapus
                        </Button>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="py-5 text-sm text-slate-500">
                  Belum ada soal. Tambahkan soal pertama di formulir berikut.
                </p>
              )}
            </Card>
            ) : (
              <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
                <section className="min-w-0 space-y-4">
                  {activeQuestion ? (
                    <Card title={`Soal ${activeQuestionIndex + 1} dari ${orderedQuestions.length}`} description={`${activeQuestion.jenis === "pilihan_ganda" ? "PG" : "ESSAY"} Â· ${activeQuestion.bobot} poin`}>
                      <div className="whitespace-pre-wrap break-words text-base leading-7 text-slate-900">{activeQuestion.soal}</div>
                      {activeQuestion.jenis === "pilihan_ganda" ? (
                        <div className="mt-5 space-y-3">
                          {activeQuestion.opsi.map((option) => (
                            <div className={`flex items-start gap-3 rounded-lg border p-3 text-sm ${option.is_correct ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white"}`} key={option.id}>
                              <span aria-hidden="true" className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold ${option.is_correct ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"}`}>{option.is_correct ? "✓" : option.label}</span>
                              <span><strong className="mr-2">{option.label}.</strong>{option.teks}</span>
                              {option.is_correct && <span className="ml-auto shrink-0 text-xs font-semibold text-emerald-800">Kunci</span>}
                            </div>
                          ))}
                          <p className="text-sm font-medium text-emerald-800">Kunci jawaban: {activeQuestion.opsi.find((option) => option.is_correct)?.label ?? "Belum tersedia"}</p>
                        </div>
                      ) : activeQuestion.kunci_essay ? (
                        <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">Panduan/kunci essay (Guru)</p>
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">{activeQuestion.kunci_essay}</p>
                        </div>
                      ) : <p className="mt-5 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">Tidak ada panduan penilaian essay.</p>}
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                        <Button aria-pressed={reviewedQuestionIds.has(activeQuestion.id)} onClick={() => setReviewedQuestionIds((current) => { const next = new Set(current); if (next.has(activeQuestion.id)) next.delete(activeQuestion.id); else next.add(activeQuestion.id); return next; })} size="small" variant={reviewedQuestionIds.has(activeQuestion.id) ? "primary" : "secondary"}>{reviewedQuestionIds.has(activeQuestion.id) ? "✓ Sudah diperiksa" : "Tandai diperiksa"}</Button>
                        <div className="flex gap-2">
                          <Button disabled={!canEdit || saving} onClick={() => editQuestion(activeQuestion)} size="small" variant="secondary">Edit</Button>
                          <Button disabled={!canEdit || saving} onClick={() => void deleteQuestion(activeQuestion)} size="small" variant="danger">Hapus</Button>
                        </div>
                      </div>
                    </Card>
                  ) : <Card title="Belum ada soal"><p className="text-sm text-slate-500">Belum ada soal. Tambahkan soal melalui formulir di bawah.</p></Card>}
                  <div className="flex justify-between gap-3">
                    <Button disabled={!activeQuestion || activeQuestionIndex === 0} onClick={() => openQuestion(activeQuestionIndex - 1)} variant="secondary">Sebelumnya</Button>
                    <Button disabled={!activeQuestion || activeQuestionIndex >= orderedQuestions.length - 1} onClick={() => openQuestion(activeQuestionIndex + 1)}>Selanjutnya</Button>
                  </div>
                </section>
                <aside className="space-y-4 lg:sticky lg:top-6">
                  <Card title="Navigasi Soal" description={`${orderedQuestions.length} soal · ${reviewedQuestionIds.size} diperiksa`}>
                    {orderedQuestions.length ? <div aria-label="Pilih nomor soal" className="grid max-h-80 grid-cols-5 gap-2 overflow-y-auto p-0.5 sm:grid-cols-7 lg:grid-cols-4">
                      {orderedQuestions.map((item, index) => {
                        const active = item.id === activeQuestion?.id;
                        const reviewed = reviewedQuestionIds.has(item.id);
                        return <button aria-label={`Soal ${index + 1}${reviewed ? ", sudah diperiksa" : ", belum diperiksa"}`} aria-current={active ? "step" : undefined} className={`relative min-h-11 rounded-md border text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${active ? "border-blue-700 bg-blue-700 text-white" : reviewed ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`} key={item.id} onClick={() => openQuestion(index)} type="button">
                          {index + 1}{reviewed && <span aria-hidden="true" className={`absolute -right-1 -top-1 grid size-4 place-items-center rounded-full text-[10px] ${active ? "bg-white text-emerald-700" : "bg-emerald-600 text-white"}`}>✓</span>}
                        </button>;
                      })}
                    </div> : <p className="text-sm text-slate-500">Nomor soal akan muncul di sini.</p>}
                    <div className="mt-4 flex flex-wrap gap-3 border-t border-slate-200 pt-3 text-xs text-slate-600"><span><i className="mr-1 inline-block size-3 rounded-sm bg-blue-700 align-middle" />Aktif</span><span><i className="mr-1 inline-block size-3 rounded-sm bg-emerald-100 align-middle ring-1 ring-emerald-300" />Diperiksa</span></div>
                  </Card>
                </aside>
              </div>
            )}
            {canEdit && (
              <Card
                title={editingId ? "Edit soal" : "Tambah soal"}
                description="Simpan soal satu per satu. Ujian tetap draft sampai Guru memilih Mulai ujian."
              >
                <form className="space-y-4" onSubmit={saveQuestion}>
                  <label
                    className="block text-sm font-medium"
                    htmlFor="question-kind"
                  >
                    Jenis soal
                    <SelectField
                      className="mt-1"
                      disabled={Boolean(editingId)}
                      id="question-kind"
                      onChange={(value) => {
                        const jenis = value as QuestionKind;
                        setQuestion((current) => ({ ...current, jenis }));
                        setOptions(emptyOptions());
                      }}
                      options={[{ value: "pilihan_ganda", label: "Pilihan ganda" }, { value: "essay", label: "Esai" }]}
                      value={question.jenis}
                    />
                  </label>
                  <label
                    className="block text-sm font-medium"
                    htmlFor="question-text"
                  >
                    Pertanyaan
                    <textarea
                      className="mt-1 block min-h-28 w-full rounded-md border border-slate-300 p-3"
                      id="question-text"
                      onChange={(event) =>
                        setQuestion((current) => ({
                          ...current,
                          soal: event.target.value,
                        }))
                      }
                      required
                      value={question.soal}
                    />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      id="question-score"
                      label="Bobot"
                      max={1000}
                      min={1}
                      onChange={(event) =>
                        setQuestion((current) => ({
                          ...current,
                          bobot: event.target.value,
                        }))
                      }
                      required
                      type="number"
                      value={question.bobot}
                    />
                    <Input
                      id="question-order"
                      label="Urutan"
                      max={65535}
                      min={0}
                      onChange={(event) =>
                        setQuestion((current) => ({
                          ...current,
                          urutan: event.target.value,
                        }))
                      }
                      required
                      type="number"
                      value={question.urutan}
                    />
                  </div>
                  {question.jenis === "essay" ? (
                    <label
                      className="block text-sm font-medium"
                      htmlFor="question-key"
                    >
                      Panduan penilaian esai (opsional)
                      <textarea
                        className="mt-1 block min-h-20 w-full rounded-md border border-slate-300 p-3"
                        id="question-key"
                        onChange={(event) =>
                          setQuestion((current) => ({
                            ...current,
                            kunci_essay: event.target.value,
                          }))
                        }
                        value={question.kunci_essay}
                      />
                    </label>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-medium">Pilihan jawaban (2–5)</h2>
                        <Button
                          disabled={options.length >= 5}
                          onClick={() =>
                            setOptions((current) => [
                              ...current,
                              {
                                label:
                                  ["A", "B", "C", "D", "E"].find(
                                    (label) =>
                                      !current.some(
                                        (item) => item.label === label,
                                      ),
                                  ) ?? `O${current.length + 1}`,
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
                          key={`option-${index}`}
                        >
                          <Input
                            id={`option-label-${index}`}
                            label="Label"
                            onChange={(event) =>
                              setOptions((current) =>
                                current.map((item, i) =>
                                  i === index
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
                              setOptions((current) =>
                                current.map((item, i) =>
                                  i === index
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
                                setOptions((current) =>
                                  current.map((item, i) => ({
                                    ...item,
                                    is_correct: i === index,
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
                                setOptions((current) =>
                                  current.filter((_, i) => i !== index),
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
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={saving} type="submit">
                      {saving
                        ? "Menyimpan…"
                        : editingId
                          ? "Simpan perubahan soal"
                          : "Simpan soal"}
                    </Button>
                    {editingId && (
                      <Button
                        disabled={saving}
                        onClick={resetForm}
                        type="button"
                        variant="secondary"
                      >
                        Batal edit
                      </Button>
                    )}
                  </div>
                </form>
              </Card>
            )}
            {canEdit && (
              <div className="flex flex-wrap justify-end gap-3">
                <Button
                  disabled={saving}
                  onClick={() => router.push("/guru/ujian")}
                  variant="secondary"
                >
                  Simpan sebagai draft
                </Button>
                <Button
                  disabled={saving || orderedQuestions.length === 0}
                  onClick={() => void publish()}
                >
                  {saving ? "Memproses…" : "Mulai ujian"}
                </Button>
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}
