import { useEffect, useState } from "react";
import { api } from "../api";

function DialogShell({ title, eyebrow, onClose, children, actions }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="modal assessment-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="assessment-title"
      >
        <div className="modal-heading">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2 id="assessment-title">{title}</h2>
          </div>
          <button
            type="button"
            className="icon-button close-button"
            aria-label="Tutup"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        {children}
        {actions && <div className="modal-actions">{actions}</div>}
      </section>
    </div>
  );
}

function ErrorMessage({ children }) {
  return children ? (
    <div className="alert alert-error modal-alert" role="alert">
      {children}
    </div>
  ) : null;
}

function localDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export function StudentTaskModal({
  task,
  token,
  onClose,
  onDownload,
  onComplete,
}) {
  const [details, setDetails] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      api(`/tugas/${task.id}`, { token }),
      api(`/tugas/${task.id}/submission`, { token }),
    ])
      .then(([taskResponse, submissionResponse]) => {
        if (!active) return;
        setDetails(taskResponse.data);
        setSubmission(submissionResponse.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [task.id, token]);

  async function submitTask(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = new FormData();
    body.append("jawaban", form.get("jawaban") || "");
    if (form.get("file")?.size) body.append("file", form.get("file"));
    setBusy(true);
    setError("");
    try {
      const response = await api(`/tugas/${task.id}/submit`, {
        method: "POST",
        token,
        body,
      });
      setSubmission(response.data);
      onComplete(response.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const currentTask = details || task;
  const graded = submission?.nilai !== null && submission?.nilai !== undefined;

  return (
    <DialogShell
      title="Detail tugas"
      eyebrow={currentTask.judul}
      onClose={onClose}
      actions={
        <button
          type="button"
          className="button button-secondary"
          onClick={onClose}
        >
          Tutup
        </button>
      }
    >
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <div className="loading-state">
          <span className="spinner" />
          Memuat detail tugas…
        </div>
      ) : (
        <div className="student-task-content">
          {currentTask.text && (
            <p className="submission-answer">{currentTask.text}</p>
          )}
          <div className="submission-heading">
            <div>
              <strong>Tenggat: {localDate(currentTask.tenggat)}</strong>
              <small>Nilai maksimal {currentTask.nilai_maks || 100}</small>
            </div>
            {submission && (
              <span
                className={`status-pill ${graded ? "status-open" : "status-draft"}`}
              >
                {graded
                  ? `Nilai ${submission.nilai}/${currentTask.nilai_maks || 100}`
                  : submission.terlambat
                    ? "Terlambat"
                    : "Terkumpul"}
              </span>
            )}
          </div>
          {currentTask.file && (
            <button
              type="button"
              className="text-link"
              onClick={() =>
                onDownload(
                  `/tugas/${currentTask.id}/download`,
                  `${currentTask.judul}-lampiran`,
                )
              }
            >
              Unduh lampiran tugas
            </button>
          )}
          {submission?.catatan && (
            <p className="submission-answer">
              Catatan guru: {submission.catatan}
            </p>
          )}
          {submission?.file && (
            <button
              type="button"
              className="text-link"
              onClick={() =>
                onDownload(
                  `/pengumpulan/${submission.id}/download`,
                  `${currentTask.judul}-jawaban`,
                )
              }
            >
              Unduh jawaban yang dikumpulkan
            </button>
          )}
          {submission?.submitted_at && (
            <p className="task-submitted-date">
              Dikumpulkan {localDate(submission.submitted_at)}
            </p>
          )}
          {!graded && (
            <form
              className="modal-fields task-submit-form"
              onSubmit={submitTask}
            >
              <label className="field">
                <span>Jawaban</span>
                <textarea
                  name="jawaban"
                  rows="5"
                  defaultValue={submission?.jawaban || ""}
                  placeholder="Tulis jawaban atau catatan untuk guru..."
                />
              </label>
              <label className="field">
                <span>
                  Lampiran <em>Opsional · maks. 10 MB</em>
                </span>
                <input name="file" type="file" />
              </label>
              <div className="modal-actions">
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={busy}
                >
                  {busy
                    ? "Mengirim…"
                    : submission
                      ? "Perbarui pengumpulan"
                      : "Kumpulkan tugas"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </DialogShell>
  );
}

export function TaskSubmissionsModal({
  task,
  token,
  onClose,
  onDownload,
  onDelete,
  onEdit,
}) {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [gradingId, setGradingId] = useState(null);

  useEffect(() => {
    let active = true;
    api(`/tugas/${task.id}/submissions`, { token })
      .then((response) => {
        if (active) setSubmissions(response.data || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [task.id, token]);

  async function gradeSubmission(event, submission) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await api(
        `/tugas/${task.id}/submissions/${submission.id}/grade`,
        {
          method: "PUT",
          token,
          body: {
            nilai: Number(form.get("nilai")),
            catatan: form.get("catatan") || "",
          },
        },
      );
      setSubmissions((current) =>
        current.map((item) =>
          item.id === submission.id ? response.data : item,
        ),
      );
      setGradingId(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <DialogShell
      title="Pengumpulan tugas"
      eyebrow={task.judul}
      onClose={onClose}
      actions={
        <>
          <button
            type="button"
            className="button button-secondary"
            onClick={onEdit}
          >
            Edit tugas
          </button>
          <button
            type="button"
            className="button button-danger-quiet"
            onClick={onDelete}
          >
            Hapus tugas
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={onClose}
          >
            Tutup
          </button>
        </>
      }
    >
      <ErrorMessage>{error}</ErrorMessage>
      {task.file && (
        <button
          type="button"
          className="text-link"
          onClick={() =>
            onDownload(`/tugas/${task.id}/download`, `${task.judul}-lampiran`)
          }
        >
          Unduh lampiran tugas
        </button>
      )}
      {loading ? (
        <div className="loading-state">
          <span className="spinner" />
          Memuat pengumpulan…
        </div>
      ) : submissions.length === 0 ? (
        <div className="empty-state">
          <strong>Belum ada pengumpulan</strong>
          <p>Pengumpulan siswa akan muncul di sini.</p>
        </div>
      ) : (
        <div className="submission-list">
          {submissions.map((submission) => (
            <article className="submission-card" key={submission.id}>
              <div className="submission-heading">
                <div>
                  <strong>{submission.siswa?.nama || "Siswa"}</strong>
                  <small>
                    {submission.siswa?.email || "—"} ·{" "}
                    {localDate(submission.submitted_at)}
                  </small>
                </div>
                <span
                  className={`status-pill ${submission.nilai !== null ? "status-open" : "status-draft"}`}
                >
                  {submission.nilai !== null
                    ? `Nilai ${submission.nilai}/${task.nilai_maks}`
                    : "Belum dinilai"}
                </span>
              </div>
              {submission.terlambat && (
                <span className="late-label">Dikumpulkan terlambat</span>
              )}
              {submission.jawaban && (
                <p className="submission-answer">{submission.jawaban}</p>
              )}
              <div className="submission-actions">
                {submission.file && (
                  <button
                    type="button"
                    className="text-link"
                    onClick={() =>
                      onDownload(
                        `/pengumpulan/${submission.id}/download`,
                        `${submission.siswa?.nama || "jawaban"}-${task.judul}`,
                      )
                    }
                  >
                    Unduh lampiran
                  </button>
                )}
                {gradingId === submission.id ? (
                  <form
                    className="grade-form"
                    onSubmit={(event) => gradeSubmission(event, submission)}
                  >
                    <label className="field">
                      <span>Nilai maksimal {task.nilai_maks}</span>
                      <input
                        name="nilai"
                        type="number"
                        min="0"
                        max={task.nilai_maks}
                        step="0.01"
                        defaultValue={submission.nilai ?? ""}
                        required
                      />
                    </label>
                    <label className="field">
                      <span>Catatan untuk siswa</span>
                      <input
                        name="catatan"
                        defaultValue={submission.catatan || ""}
                      />
                    </label>
                    <div className="grade-actions">
                      <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => setGradingId(null)}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="button button-primary"
                        disabled={busy}
                      >
                        {busy ? "Menyimpan…" : "Simpan nilai"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="button button-secondary grade-open"
                    onClick={() => setGradingId(submission.id)}
                  >
                    Beri nilai
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </DialogShell>
  );
}

export function ExamBuilderModal({
  course,
  courses = [],
  token,
  onClose,
  onComplete,
}) {
  const [exam, setExam] = useState(null);
  const [questionCount, setQuestionCount] = useState(0);
  const [questionType, setQuestionType] = useState("pilihan_ganda");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function createExam(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const parseDate = (value) => (value ? new Date(value).toISOString() : null);
    try {
      const response = await api(`/kelas/${values.get("kelas_id")}/ujian`, {
        method: "POST",
        token,
        body: {
          judul: values.get("judul"),
          text: values.get("text") || "",
          waktu_mulai: parseDate(values.get("waktu_mulai")),
          waktu_selesai: parseDate(values.get("waktu_selesai")),
          durasi_menit: values.get("durasi_menit")
            ? Number(values.get("durasi_menit"))
            : null,
          acak_soal: values.get("acak_soal") === "on",
          tampilkan_hasil: values.get("tampilkan_hasil") === "on",
          is_published: false,
        },
      });
      setExam(response.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function addQuestion(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const type = values.get("jenis");
    const options =
      type === "pilihan_ganda"
        ? ["A", "B", "C", "D"].map((label) => ({
            label,
            teks: values.get(`option_${label}`),
            is_correct: values.get("correct") === label,
          }))
        : undefined;
    setBusy(true);
    setError("");
    try {
      await api(`/ujian/${exam.id}/soal`, {
        method: "POST",
        token,
        body: {
          soal: values.get("soal"),
          jenis: type,
          bobot: Number(values.get("bobot")),
          kunci_essay: values.get("kunci_essay") || null,
          urutan: questionCount,
          ...(options ? { opsi: options } : {}),
        },
      });
      setQuestionCount((count) => count + 1);
      setSaved(true);
      form.reset();
      setQuestionType("pilihan_ganda");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function finish(publish) {
    if (publish && questionCount === 0) {
      setError("Tambahkan setidaknya satu soal sebelum menerbitkan ujian.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (publish)
        await api(`/ujian/${exam.id}`, {
          method: "PUT",
          token,
          body: { is_published: true },
        });
      onComplete(
        publish
          ? "Ujian berhasil diterbitkan."
          : "Ujian disimpan sebagai draf.",
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <DialogShell
      title={exam ? "Tambahkan soal ujian" : "Buat ujian"}
      eyebrow={exam?.judul || course.nama}
      onClose={onClose}
      actions={
        exam && (
          <>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => finish(false)}
              disabled={busy}
            >
              Simpan draf
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={() => finish(true)}
              disabled={busy}
            >
              {busy ? "Menyimpan…" : "Terbitkan ujian"}
            </button>
          </>
        )
      }
    >
      <ErrorMessage>{error}</ErrorMessage>
      {!exam ? (
        <form className="modal-fields" onSubmit={createExam}>
          <label className="field">
            <span>Kelas</span>
            <select name="kelas_id" defaultValue={course.id} required>
              {courses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nama}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Judul ujian</span>
            <input name="judul" required maxLength="255" />
          </label>
          <label className="field">
            <span>Petunjuk</span>
            <textarea name="text" rows="3" />
          </label>
          <div className="form-row">
            <label className="field">
              <span>
                Mulai <em>Opsional</em>
              </span>
              <input name="waktu_mulai" type="datetime-local" />
            </label>
            <label className="field">
              <span>
                Selesai <em>Opsional</em>
              </span>
              <input name="waktu_selesai" type="datetime-local" />
            </label>
          </div>
          <label className="field">
            <span>
              Durasi (menit) <em>Opsional</em>
            </span>
            <input name="durasi_menit" type="number" min="1" max="600" />
          </label>
          <label className="check-field">
            <input name="acak_soal" type="checkbox" />
            <span>Acak urutan soal</span>
          </label>
          <label className="check-field">
            <input name="tampilkan_hasil" type="checkbox" defaultChecked />
            <span>Tampilkan hasil kepada siswa</span>
          </label>
          <div className="modal-actions">
            <button
              type="submit"
              className="button button-primary"
              disabled={busy}
            >
              {busy ? "Menyimpan…" : "Lanjut ke soal"}
            </button>
          </div>
        </form>
      ) : (
        <div className="question-builder">
          <div className="builder-progress">
            <span>{questionCount} soal ditambahkan</span>
            <span>{saved ? "Perubahan tersimpan" : "Draf ujian"}</span>
          </div>
          <form className="modal-fields" onSubmit={addQuestion}>
            <label className="field">
              <span>Pertanyaan</span>
              <textarea name="soal" rows="3" required />
            </label>
            <div className="form-row">
              <label className="field">
                <span>Jenis soal</span>
                <select
                  name="jenis"
                  value={questionType}
                  onChange={(event) => setQuestionType(event.target.value)}
                >
                  <option value="pilihan_ganda">Pilihan ganda</option>
                  <option value="essay">Esai</option>
                </select>
              </label>
              <label className="field">
                <span>Bobot nilai</span>
                <input
                  name="bobot"
                  type="number"
                  min="1"
                  max="1000"
                  defaultValue="1"
                  required
                />
              </label>
            </div>
            {questionType === "pilihan_ganda" ? (
              <fieldset className="question-options">
                <legend>Empat pilihan jawaban · pilih kunci jawaban</legend>
                {["A", "B", "C", "D"].map((label) => (
                  <label className="option-editor" key={label}>
                    <input
                      type="radio"
                      name="correct"
                      value={label}
                      required={label === "A"}
                    />
                    <span>{label}</span>
                    <input
                      name={`option_${label}`}
                      placeholder={`Pilihan ${label}`}
                      required
                    />
                  </label>
                ))}
              </fieldset>
            ) : (
              <label className="field">
                <span>
                  Kunci jawaban esai <em>Opsional</em>
                </span>
                <textarea
                  name="kunci_essay"
                  rows="3"
                  placeholder="Panduan penilaian untuk guru"
                />
              </label>
            )}
            <div className="modal-actions">
              <button
                type="submit"
                className="button button-secondary"
                disabled={busy}
              >
                {busy ? "Menyimpan…" : "Tambah soal"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DialogShell>
  );
}

export function ExamResultsModal({ exam, token, onClose, onDelete, onEdit }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyKey, setBusyKey] = useState("");

  useEffect(() => {
    let active = true;
    api(`/ujian/${exam.id}/hasil`, { token })
      .then((response) => {
        if (active) setResults(response.data || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [exam.id, token]);

  async function gradeEssay(event, result, answer) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const key = `${result.id}-${answer.soal_id}`;
    setBusyKey(key);
    setError("");
    try {
      await api(
        `/ujian/${exam.id}/hasil/${result.id}/soal/${answer.soal_id}/grade`,
        {
          method: "PUT",
          token,
          body: {
            skor: Number(values.get("skor")),
            catatan: values.get("catatan") || "",
          },
        },
      );
      setLoading(true);
      const refreshed = await api(`/ujian/${exam.id}/hasil`, { token });
      setResults(refreshed.data || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyKey("");
      setLoading(false);
    }
  }

  return (
    <DialogShell
      title="Hasil dan penilaian"
      eyebrow={exam.judul}
      onClose={onClose}
      actions={
        <>
          <button
            type="button"
            className="button button-secondary"
            onClick={onEdit}
          >
            Edit ujian
          </button>
          <button
            type="button"
            className="button button-danger-quiet"
            onClick={onDelete}
          >
            Hapus ujian
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={onClose}
          >
            Tutup
          </button>
        </>
      }
    >
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <div className="loading-state">
          <span className="spinner" />
          Memuat hasil ujian…
        </div>
      ) : results.length === 0 ? (
        <div className="empty-state">
          <strong>Belum ada hasil ujian</strong>
          <p>Hasil siswa akan muncul setelah mereka mengerjakan ujian.</p>
        </div>
      ) : (
        <div className="exam-result-list">
          {results.map((result) => (
            <article className="exam-result-card" key={result.id}>
              <div className="submission-heading">
                <div>
                  <strong>{result.siswa?.nama || "Siswa"}</strong>
                  <small>
                    {localDate(result.mulai_at)} · {result.status}
                  </small>
                </div>
                <span className="status-pill status-open">
                  {result.skor ?? 0}/{result.skor_maks ?? 0}
                </span>
              </div>
              {(result.jawaban || [])
                .filter((answer) => answer.soal?.jenis === "essay")
                .map((answer) => (
                  <form
                    className="essay-grade"
                    key={answer.id}
                    onSubmit={(event) => gradeEssay(event, result, answer)}
                  >
                    <p>
                      <strong>{answer.soal.soal}</strong>
                    </p>
                    <blockquote>
                      {answer.jawaban_essay || "Tidak ada jawaban."}
                    </blockquote>
                    <div className="form-row">
                      <label className="field">
                        <span>Nilai · maks. {answer.soal.bobot}</span>
                        <input
                          name="skor"
                          type="number"
                          min="0"
                          max={answer.soal.bobot}
                          step="0.01"
                          defaultValue={answer.skor ?? ""}
                          required
                        />
                      </label>
                      <label className="field">
                        <span>Catatan</span>
                        <input
                          name="catatan"
                          defaultValue={answer.catatan || ""}
                        />
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="button button-secondary"
                      disabled={busyKey === `${result.id}-${answer.soal_id}`}
                    >
                      {busyKey === `${result.id}-${answer.soal_id}`
                        ? "Menyimpan…"
                        : "Simpan penilaian"}
                    </button>
                  </form>
                ))}
            </article>
          ))}
        </div>
      )}
    </DialogShell>
  );
}

function toLocalDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ExamManagementModal({
  exam,
  token,
  onClose,
  onComplete,
  onDelete,
}) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [questionType, setQuestionType] = useState("pilihan_ganda");
  const [options, setOptions] = useState(
    ["A", "B", "C", "D"].map((label) => ({
      label,
      teks: "",
      is_correct: false,
    })),
  );
  const [correctIndex, setCorrectIndex] = useState(0);
  const [pendingDelete, setPendingDelete] = useState(null);

  useEffect(() => {
    let active = true;
    api(`/ujian/${exam.id}`, { token })
      .then((response) => {
        if (active) setDetails(response.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [exam.id, token]);

  async function reloadExam() {
    const response = await api(`/ujian/${exam.id}`, { token });
    setDetails(response.data);
  }

  async function saveExam(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const dateValue = (value) => (value ? new Date(value).toISOString() : null);
    setBusy(true);
    setError("");
    try {
      await api(`/ujian/${exam.id}`, {
        method: "PUT",
        token,
        body: {
          judul: values.get("judul"),
          text: values.get("text") || "",
          waktu_mulai: dateValue(values.get("waktu_mulai")),
          waktu_selesai: dateValue(values.get("waktu_selesai")),
          durasi_menit: values.get("durasi_menit")
            ? Number(values.get("durasi_menit"))
            : null,
          acak_soal: values.get("acak_soal") === "on",
          tampilkan_hasil: values.get("tampilkan_hasil") === "on",
          is_published: values.get("is_published") === "on",
        },
      });
      await reloadExam();
      onComplete("Pengaturan ujian berhasil diperbarui.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function beginEditQuestion(question) {
    setEditingQuestion(question);
    setQuestionType(question.jenis);
    const existingOptions = (question.opsi || []).map((option) => ({
      label: option.label,
      teks: option.teks,
      is_correct: option.is_correct,
    }));
    setOptions(
      existingOptions.length
        ? existingOptions
        : ["A", "B", "C", "D"].map((label) => ({
            label,
            teks: "",
            is_correct: false,
          })),
    );
    setCorrectIndex(
      Math.max(
        0,
        existingOptions.findIndex((option) => option.is_correct),
      ),
    );
    setError("");
  }

  function resetQuestionForm() {
    setEditingQuestion(null);
    setQuestionType("pilihan_ganda");
    setOptions(
      ["A", "B", "C", "D"].map((label) => ({
        label,
        teks: "",
        is_correct: false,
      })),
    );
    setCorrectIndex(0);
  }

  async function saveQuestion(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const payload = {
      soal: values.get("soal"),
      jenis: questionType,
      bobot: Number(values.get("bobot")),
      urutan: editingQuestion?.urutan ?? (details?.soal?.length || 0),
    };
    if (questionType === "essay") {
      payload.kunci_essay = values.get("kunci_essay") || null;
    } else {
      payload.opsi = options.map((option, index) => ({
        ...option,
        teks: values.get(`option_${index}`),
        is_correct: correctIndex === index,
      }));
    }

    setBusy(true);
    setError("");
    try {
      await api(
        editingQuestion
          ? `/ujian/${exam.id}/soal/${editingQuestion.id}`
          : `/ujian/${exam.id}/soal`,
        { method: editingQuestion ? "PUT" : "POST", token, body: payload },
      );
      resetQuestionForm();
      await reloadExam();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteQuestion() {
    if (!pendingDelete) return;
    setBusy(true);
    setError("");
    try {
      await api(`/ujian/${exam.id}/soal/${pendingDelete.id}`, {
        method: "DELETE",
        token,
      });
      setPendingDelete(null);
      await reloadExam();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <DialogShell
      title="Kelola ujian"
      eyebrow={exam.judul}
      onClose={onClose}
      actions={
        <>
          <button
            type="button"
            className="button button-danger-quiet"
            onClick={onDelete}
          >
            Hapus ujian
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={onClose}
          >
            Tutup
          </button>
        </>
      }
    >
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <div className="loading-state">
          <span className="spinner" />
          Memuat ujian…
        </div>
      ) : (
        details && (
          <div className="exam-management">
            <form className="modal-fields" onSubmit={saveExam}>
              <h3>Pengaturan ujian</h3>
              <label className="field">
                <span>Judul ujian</span>
                <input name="judul" defaultValue={details.judul} required />
              </label>
              <label className="field">
                <span>Petunjuk</span>
                <textarea
                  name="text"
                  rows="3"
                  defaultValue={details.text || ""}
                />
              </label>
              <div className="form-row">
                <label className="field">
                  <span>Mulai</span>
                  <input
                    name="waktu_mulai"
                    type="datetime-local"
                    defaultValue={toLocalDateTime(details.waktu_mulai)}
                  />
                </label>
                <label className="field">
                  <span>Selesai</span>
                  <input
                    name="waktu_selesai"
                    type="datetime-local"
                    defaultValue={toLocalDateTime(details.waktu_selesai)}
                  />
                </label>
              </div>
              <label className="field">
                <span>Durasi (menit)</span>
                <input
                  name="durasi_menit"
                  type="number"
                  min="1"
                  max="600"
                  defaultValue={details.durasi_menit || ""}
                />
              </label>
              <label className="check-field">
                <input
                  name="acak_soal"
                  type="checkbox"
                  defaultChecked={Boolean(details.acak_soal)}
                />
                <span>Acak urutan soal</span>
              </label>
              <label className="check-field">
                <input
                  name="tampilkan_hasil"
                  type="checkbox"
                  defaultChecked={Boolean(details.tampilkan_hasil)}
                />
                <span>Tampilkan hasil kepada siswa</span>
              </label>
              <label className="check-field">
                <input
                  name="is_published"
                  type="checkbox"
                  defaultChecked={Boolean(details.is_published)}
                />
                <span>Terbitkan ujian</span>
              </label>
              <button
                type="submit"
                className="button button-primary"
                disabled={busy}
              >
                {busy ? "Menyimpan…" : "Simpan pengaturan"}
              </button>
            </form>

            <section className="question-management">
              <h3>Soal ({details.soal?.length || 0})</h3>
              {(details.soal || []).map((question, index) => (
                <article className="managed-question" key={question.id}>
                  <div>
                    <strong>
                      {index + 1}. {question.soal}
                    </strong>
                    <small>
                      {question.jenis === "essay" ? "Esai" : "Pilihan ganda"} ·{" "}
                      {question.bobot} poin
                    </small>
                  </div>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => beginEditQuestion(question)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-button danger-text"
                      onClick={() => setPendingDelete(question)}
                    >
                      Hapus
                    </button>
                  </div>
                </article>
              ))}
              {pendingDelete && (
                <div className="delete-confirm">
                  <span>Hapus soal ini?</span>
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => setPendingDelete(null)}
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    className="button button-danger"
                    onClick={deleteQuestion}
                    disabled={busy}
                  >
                    Hapus soal
                  </button>
                </div>
              )}
            </section>

            <form
              className="modal-fields question-editor"
              key={editingQuestion?.id || "new-question"}
              onSubmit={saveQuestion}
            >
              <h3>{editingQuestion ? "Edit soal" : "Tambah soal"}</h3>
              <label className="field">
                <span>Pertanyaan</span>
                <textarea
                  name="soal"
                  rows="3"
                  defaultValue={editingQuestion?.soal || ""}
                  required
                />
              </label>
              <div className="form-row">
                <label className="field">
                  <span>Jenis soal</span>
                  <select
                    value={questionType}
                    onChange={(event) => setQuestionType(event.target.value)}
                    disabled={Boolean(editingQuestion)}
                  >
                    <option value="pilihan_ganda">Pilihan ganda</option>
                    <option value="essay">Esai</option>
                  </select>
                </label>
                <label className="field">
                  <span>Bobot nilai</span>
                  <input
                    name="bobot"
                    type="number"
                    min="1"
                    max="1000"
                    defaultValue={editingQuestion?.bobot || 1}
                    required
                  />
                </label>
              </div>
              {questionType === "essay" ? (
                <label className="field">
                  <span>
                    Kunci jawaban esai <em>Opsional</em>
                  </span>
                  <textarea
                    name="kunci_essay"
                    rows="3"
                    defaultValue={editingQuestion?.kunci_essay || ""}
                  />
                </label>
              ) : (
                <fieldset className="question-options">
                  <legend>Pilihan jawaban · pilih satu jawaban benar</legend>
                  {options.map((option, index) => (
                    <label className="option-editor" key={index}>
                      <input
                        type="radio"
                        name="correct_option"
                        checked={correctIndex === index}
                        onChange={() => setCorrectIndex(index)}
                      />
                      <input
                        aria-label={`Label pilihan ${index + 1}`}
                        value={option.label}
                        onChange={(event) =>
                          setOptions((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, label: event.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                      <input
                        name={`option_${index}`}
                        placeholder={`Pilihan ${index + 1}`}
                        value={option.teks}
                        onChange={(event) =>
                          setOptions((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, teks: event.target.value }
                                : item,
                            ),
                          )
                        }
                        required
                      />
                    </label>
                  ))}
                  <div className="question-option-actions">
                    <button
                      type="button"
                      className="text-button"
                      onClick={() =>
                        setOptions((current) => [
                          ...current,
                          {
                            label: String.fromCharCode(65 + current.length),
                            teks: "",
                            is_correct: false,
                          },
                        ])
                      }
                      disabled={options.length >= 5}
                    >
                      Tambah pilihan
                    </button>
                    <button
                      type="button"
                      className="text-button danger-text"
                      onClick={() => {
                        setOptions((current) => current.slice(0, -1));
                        setCorrectIndex((current) =>
                          Math.min(current, options.length - 2),
                        );
                      }}
                      disabled={options.length <= 2}
                    >
                      Hapus pilihan
                    </button>
                  </div>
                </fieldset>
              )}
              <div className="modal-actions">
                {editingQuestion && (
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={resetQuestionForm}
                  >
                    Batal edit
                  </button>
                )}
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={busy}
                >
                  {busy
                    ? "Menyimpan…"
                    : editingQuestion
                      ? "Simpan soal"
                      : "Tambah soal"}
                </button>
              </div>
            </form>
          </div>
        )
      )}
    </DialogShell>
  );
}
