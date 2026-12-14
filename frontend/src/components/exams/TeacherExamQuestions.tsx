"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import type { ApiItem, ApiList, Kelas, SoalUjian, Ujian } from "@/lib/lms";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useConfirm } from "@/components/ui/ConfirmDialogProvider";
import Input from "@/components/ui/Input";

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

  function editQuestion(item: SoalUjian) {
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
        <Button onClick={() => router.push("/guru/ujian")} variant="secondary">
          Kembali ke kelola ujian
        </Button>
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
        <Card title="Memuat ujian">
          <p className="text-sm text-slate-500">Memuat soal…</p>
        </Card>
      ) : (
        exam && (
          <>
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
                    <select
                      className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 px-3"
                      disabled={Boolean(editingId)}
                      id="question-kind"
                      onChange={(event) => {
                        const jenis = event.target.value as QuestionKind;
                        setQuestion((current) => ({ ...current, jenis }));
                        setOptions(emptyOptions());
                      }}
                      value={question.jenis}
                    >
                      <option value="pilihan_ganda">Pilihan ganda</option>
                      <option value="essay">Esai</option>
                    </select>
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
