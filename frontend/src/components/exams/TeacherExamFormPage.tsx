"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import {
  localDateTimeForApi,
  parseLocalDateTime,
  type ApiItem,
  type ApiList,
  type Kelas,
  type Ujian,
} from "@/lib/lms";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { LoadingSkeleton, SkeletonBlock } from "@/components/ui/Skeleton";
import Input from "@/components/ui/Input";

type FormValues = {
  judul: string;
  text: string;
  waktu_mulai: string;
  waktu_selesai: string;
  durasi_menit: string;
  acak_soal: boolean;
  tampilkan_hasil: boolean;
  is_published: boolean;
};
const initialValues: FormValues = {
  judul: "",
  text: "",
  waktu_mulai: "",
  waktu_selesai: "",
  durasi_menit: "",
  acak_soal: false,
  tampilkan_hasil: true,
  is_published: false,
};
const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "Ujian gagal dimuat atau disimpan.";

function toInput(value: string | null) {
  const date = parseLocalDateTime(value);
  if (!date) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function TeacherExamFormPage({ examId }: { examId?: number }) {
  const router = useRouter();
  const [classes, setClasses] = useState<Kelas[]>([]);
  const [classId, setClassId] = useState("");
  const [values, setValues] = useState<FormValues>(initialValues);
  const [loading, setLoading] = useState(Boolean(examId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const editing = Boolean(examId);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const classesResponse = await apiRequest<ApiList<Kelas>>("/kelas");
      setClasses(classesResponse.data);
      if (examId) {
        const examResponse = await apiRequest<ApiItem<Ujian>>(
          `/ujian/${examId}`,
        );
        const exam = examResponse.data;
        setClassId(String(exam.kelas_id));
        setValues({
          judul: exam.judul,
          text: exam.text ?? "",
          waktu_mulai: toInput(exam.waktu_mulai),
          waktu_selesai: toInput(exam.waktu_selesai),
          durasi_menit: exam.durasi_menit?.toString() ?? "",
          acak_soal: exam.acak_soal,
          tampilkan_hasil: exam.tampilkan_hasil,
          is_published: exam.is_published,
        });
      } else
        setClassId(
          (current) => current || classesResponse.data[0]?.id.toString() || "",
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

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!editing && !classId) {
      setError("Pilih kelas terlebih dahulu.");
      return;
    }
    const action = (event.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    setSaving(true);
    setError("");
    try {
      const body = {
        judul: values.judul.trim(),
        text: values.text.trim() || null,
        waktu_mulai: localDateTimeForApi(values.waktu_mulai),
        waktu_selesai: localDateTimeForApi(values.waktu_selesai),
        durasi_menit: values.durasi_menit ? Number(values.durasi_menit) : null,
        acak_soal: values.acak_soal,
        tampilkan_hasil: values.tampilkan_hasil,
        is_published: editing ? values.is_published : false,
      };
      console.log(
        "input:", values.waktu_mulai, values.waktu_selesai,
        "sent:", body.waktu_mulai, body.waktu_selesai,
      );
      let saved: Ujian;
      if (examId)
        saved = (
          await apiRequest<ApiItem<Ujian>>(`/ujian/${examId}`, {
            method: "PUT",
            body,
          })
        ).data;
      else
        saved = (
          await apiRequest<ApiItem<Ujian>>(`/kelas/${classId}/ujian`, {
            method: "POST",
            body,
          })
        ).data;
      if (!editing && action?.value === "questions")
        router.push(`/guru/ujian/${saved.id}/soal`);
      else router.push("/guru/ujian");
    } catch (saveError) {
      setError(messageOf(saveError));
    } finally {
      setSaving(false);
    }
  }

  if (loading)
    return (
      <div className="mx-auto max-w-3xl">
        <Card title="Ujian">
          <LoadingSkeleton className="space-y-5" label="Memuat informasi ujian">
            <SkeletonBlock className="h-11 w-full" />
            <SkeletonBlock className="h-28 w-full rounded-lg" />
            <div className="grid gap-4 sm:grid-cols-2">
              <SkeletonBlock className="h-11 w-full" />
              <SkeletonBlock className="h-11 w-full" />
            </div>
            <SkeletonBlock className="h-10 w-32 rounded-md" />
          </LoadingSkeleton>
        </Card>
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <p className="text-sm text-slate-500">Kelola ujian</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">
          {editing ? "Edit informasi ujian" : "Buat ujian"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {editing
            ? "Perbarui pengaturan ujian pada halaman ini."
            : "Isi informasi ujian. Ujian baru disimpan sebagai draft."}
        </p>
      </header>
      {error && (
        <div
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          role="alert"
        >
          {error}
          <Button
            className="ml-2"
            onClick={() => void load()}
            size="small"
            variant="secondary"
          >
            Coba lagi
          </Button>
        </div>
      )}
      <Card title="Informasi ujian">
        <form className="space-y-4" id="teacher-exam-form" onSubmit={save}>
          {!editing && (
            <label className="block text-sm font-medium" htmlFor="exam-class">
              Kelas
              <select
                className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 bg-white px-3"
                id="exam-class"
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
          {editing && (
            <p className="text-sm text-slate-600">
              Kelas:{" "}
              {classes.find((kelas) => String(kelas.id) === classId)?.nama ??
                "Kelas ujian"}
            </p>
          )}
          <Input
            id="exam-title"
            label="Nama ujian"
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                judul: event.target.value,
              }))
            }
            required
            value={values.judul}
          />
          <label
            className="block text-sm font-medium"
            htmlFor="exam-description"
          >
            Deskripsi
            <textarea
              className="mt-1 block min-h-24 w-full rounded-md border border-slate-300 p-3"
              id="exam-description"
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  text: event.target.value,
                }))
              }
              value={values.text}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="exam-start"
              label="Waktu mulai"
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  waktu_mulai: event.target.value,
                }))
              }
              type="datetime-local"
              value={values.waktu_mulai}
            />
            <Input
              id="exam-end"
              label="Waktu selesai"
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  waktu_selesai: event.target.value,
                }))
              }
              type="datetime-local"
              value={values.waktu_selesai}
            />
          </div>
          <Input
            id="exam-duration"
            label="Durasi (menit, 1–600)"
            max={600}
            min={1}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                durasi_menit: event.target.value,
              }))
            }
            type="number"
            value={values.durasi_menit}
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
                  checked={values[key]}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      [key]: event.target.checked,
                    }))
                  }
                  type="checkbox"
                />
                {label}
              </label>
            ))}
            {editing && (
              <label className="flex items-center gap-2">
                <input
                  checked={values.is_published}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      is_published: event.target.checked,
                    }))
                  }
                  type="checkbox"
                />
                Publikasikan ujian
              </label>
            )}
          </div>
        </form>
      </Card>
      <div className="flex flex-wrap justify-end gap-3">
        <Button
          disabled={saving}
          onClick={() => router.push("/guru/ujian")}
          variant="secondary"
        >
          Batal
        </Button>
        {editing ? (
          <Button disabled={saving} form="teacher-exam-form" type="submit">
            {saving ? "Menyimpan…" : "Simpan perubahan"}
          </Button>
        ) : (
          <>
            <Button
              disabled={saving}
              form="teacher-exam-form"
              name="action"
              value="draft"
              type="submit"
              variant="secondary"
            >
              {saving ? "Menyimpan…" : "Simpan draft"}
            </Button>
            <Button
              disabled={saving}
              form="teacher-exam-form"
              name="action"
              value="questions"
              type="submit"
            >
              {saving ? "Menyimpan…" : "Tambahkan soal"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
