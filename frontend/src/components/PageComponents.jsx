import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { formatDate, initials } from "../utils/pageUtils";

export function Icon({ name, size = 20 }) {
  const paths = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v11h14V9M9 20v-6h6v6" />
      </>
    ),
    book: (
      <>
        <path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 1 4 17.5z" />
        <path d="M4 16h16M8 6h7" />
      </>
    ),
    people: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    tasks: (
      <>
        <path d="M9 5h11M9 12h11M9 19h11" />
        <path d="m3 5 1 1 2-2M3 12l1 1 2-2M3 19l1 1 2-2" />
      </>
    ),
    exam: (
      <>
        <path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-3" />
        <path d="M8 3a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2 2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2ZM8 12l2 2 5-5" />
      </>
    ),
    folder: (
      <>
        <path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <path d="M3 9h18" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5M21 12H9" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    upload: (
      <>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <path d="m17 8-5-5-5 5M12 3v12" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name] || paths.book}
    </svg>
  );
}

export function PageHeading({ eyebrow, title, description, actions }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </div>
  );
}

export function Modal({
  title,
  description,
  onClose,
  onSubmit,
  children,
  submitLabel = "Simpan",
  error,
  busy,
  submitClassName = "button-primary",
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-heading">
          <div>
            <h2 id="modal-title">{title}</h2>
            {description && <p>{description}</p>}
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
        <form onSubmit={onSubmit}>
          {error && (
            <div className="alert alert-error modal-alert" role="alert">
              {error}
            </div>
          )}
          <div className="modal-fields">{children}</div>
          <div className="modal-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={onClose}
            >
              Batal
            </button>
            <button
              type="submit"
              className={`button ${submitClassName}`}
              disabled={busy}
            >
              {submitLabel}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function StatCard({ label, value, detail, icon, tone }) {
  return (
    <article className="stat-card">
      <span className={`stat-icon stat-${tone}`}>
        <Icon name={icon} size={20} />
      </span>
      <div className="stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

export function CourseCard({ course, index, onClick }) {
  const colors = ["course-blue", "course-green", "course-sand", "course-lilac"];
  return (
    <button className="course-card" onClick={onClick}>
      <div className={`course-cover ${colors[index % colors.length]}`}>
        <span className="course-subject">
          {course.nama?.split(/\s+/).slice(0, 2).join(" ") || "Kelas"}
        </span>
        <span className="course-cover-icon">
          <Icon name="book" size={25} />
        </span>
      </div>
      <div className="course-card-body">
        <span className="course-code">{course.kode || "RUANG KELAS"}</span>
        <h3>{course.nama}</h3>
        <p>{course.deskripsi || "Ruang belajar dan kegiatan kelas."}</p>
        <div className="course-card-bottom">
          <span className="teacher-avatar">
            {initials(course.guru?.nama || "Guru")}
          </span>
          <span>{course.guru?.nama || "Kelas pembelajaran"}</span>
          <Icon name="arrow" size={16} />
        </div>
      </div>
    </button>
  );
}

export function TaskRow({ task, onOpen }) {
  const deadline = task.tenggat ? new Date(task.tenggat) : null;
  const due = deadline && !Number.isNaN(deadline.getTime());
  const hasSubmissionStatus = Object.prototype.hasOwnProperty.call(
    task,
    "pengumpulan_saya",
  );
  const submission = task.pengumpulan_saya;
  const submissionStatus = !hasSubmissionStatus
    ? null
    : submission?.nilai !== null && submission?.nilai !== undefined
      ? { label: "Dinilai", tone: "status-open" }
      : submission
        ? {
            label: submission.terlambat
              ? "Terkumpul terlambat"
              : "Terkumpul",
            tone: submission.terlambat ? "status-late" : "status-open",
          }
        : { label: "Belum dikerjakan", tone: "status-draft" };
  return (
    <button className="task-row" onClick={onOpen}>
      <span className="row-icon task-icon">
        <Icon name="tasks" size={18} />
      </span>
      <span className="row-copy">
        <strong>{task.judul}</strong>
        <small>
          {task.kelas?.nama || "Kelas"} · {task.nilai_maks || 100} poin
        </small>
      </span>
      <span className="row-date">
        <strong>{due ? formatDate(task.tenggat) : "—"}</strong>
        <small>
          {due
            ? deadline.toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "Tanpa tenggat"}
        </small>
      </span>
      {submissionStatus && (
        <span className={`status-pill ${submissionStatus.tone}`}>
          {submissionStatus.label}
        </span>
      )}
      <Icon name="chevron" size={16} />
    </button>
  );
}

export function ExamRow({ exam, onOpen }) {
  const hasResultStatus = Object.prototype.hasOwnProperty.call(
    exam,
    "hasil_saya",
  );
  const result = exam.hasil_saya;
  const resultStatus = !hasResultStatus
    ? null
    : !result
      ? { label: "Belum dikerjakan", tone: "status-draft" }
      : result.status === "berlangsung"
        ? { label: "Belum selesai", tone: "status-draft" }
        : result.status === "menunggu_penilaian"
          ? { label: "Menunggu penilaian", tone: "status-late" }
          : { label: "Selesai", tone: "status-open" };
  const content = (
    <>
      <span className="row-icon exam-icon">
        <Icon name="exam" size={18} />
      </span>
      <span className="row-copy">
        <strong>{exam.judul}</strong>
        <small>
          {exam.kelas?.nama || "Kelas"} ·{" "}
          {exam.durasi_menit
            ? `${exam.durasi_menit} menit`
            : "Durasi ditentukan guru"}
        </small>
      </span>
      <span
        className={`status-pill ${
          resultStatus?.tone ||
          (exam.is_published ? "status-open" : "status-draft")
        }`}
      >
        {resultStatus?.label ||
          (onOpen
            ? "Lihat hasil"
            : exam.is_published
              ? "Terbit"
              : "Belum terbit")}
      </span>
      {onOpen && <Icon name="chevron" size={16} />}
    </>
  );
  return onOpen ? (
    <button className="task-row exam-row" onClick={onOpen}>
      {content}
    </button>
  ) : (
    <article className="task-row exam-row">{content}</article>
  );
}

export function MaterialRow({ material, onDownload, onDelete }) {
  return (
    <div className="material-entry">
      <button className="task-row material-row" onClick={onDownload}>
        <span className="row-icon material-icon">
          <Icon name="folder" size={18} />
        </span>
        <span className="row-copy">
          <strong>{material.judul}</strong>
          <small>
            {material.kelas?.nama || "Kelas"}
            {material.ukuran
              ? ` · ${Math.max(1, Math.round(material.ukuran / 1024))} KB`
              : ""}
          </small>
        </span>
        <span className="row-action">Unduh</span>
        <Icon name="arrow" size={16} />
      </button>
      {onDelete && (
        <button
          type="button"
          className="text-button danger-text material-delete"
          onClick={onDelete}
        >
          Hapus
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, description }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name="book" size={21} />
      </span>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

export function ClassMembersPanel({ course, token, refreshKey, onRemove }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api(`/kelas/${course.id}/anggota`, { token })
      .then((response) => {
        if (active) setMembers(response.data || []);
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
  }, [course.id, token, refreshKey]);

  if (loading)
    return (
      <div className="loading-state">
        <span className="spinner" />
        Memuat anggota kelas…
      </div>
    );
  if (error)
    return (
      <div className="alert alert-error" role="alert">
        {error}
      </div>
    );
  if (!members.length)
    return (
      <EmptyState
        title="Belum ada siswa"
        description="Siswa yang bergabung ke kelas akan ditampilkan di sini."
      />
    );

  return (
    <div className="member-list">
      {members.map((member) => (
        <article className="member-row" key={member.id}>
          <span className="avatar avatar-small">{initials(member.nama)}</span>
          <span className="member-copy">
            <strong>{member.nama}</strong>
            <small>
              {member.email}
              {member.nis ? ` · ${member.nis}` : ""}
            </small>
          </span>
          <button
            type="button"
            className="text-button danger-text"
            onClick={() => onRemove(member)}
          >
            Keluarkan
          </button>
        </article>
      ))}
    </div>
  );
}

export function ExamModal({ exam, token, onClose, onComplete }) {
  const [phase, setPhase] = useState("loading");
  const [examData, setExamData] = useState(null);
  const [result, setResult] = useState(null);
  const [answers, setAnswers] = useState({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [deadline, setDeadline] = useState(null);
  const [remaining, setRemaining] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isFinishing = useRef(false);

  useEffect(() => {
    let active = true;
    api(`/ujian/${exam.id}/hasil-saya`, { token })
      .then((response) => {
        if (!active) return;
        setResult(response.data);
        setPhase(
          response.data && response.data.status !== "berlangsung"
            ? "result"
            : "intro",
        );
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.message);
        setPhase(requestError.status === 403 ? "result-hidden" : "intro");
      });
    return () => {
      active = false;
    };
  }, [exam.id, token]);

  useEffect(() => {
    if (!deadline || phase !== "taking") return undefined;
    let timer;
    const expire = async () => {
      if (isFinishing.current) return;
      isFinishing.current = true;
      setBusy(true);
      try {
        const response = await api(`/ujian/${exam.id}/finish`, {
          method: "POST",
          token,
        });
        setResult(response.data);
        setPhase("result");
        onComplete(
          response.message ||
            "Waktu ujian berakhir. Jawaban telah dikumpulkan.",
        );
      } catch (requestError) {
        isFinishing.current = false;
        setError(requestError.message);
      } finally {
        setBusy(false);
      }
    };
    const updateRemaining = () => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) {
        clearInterval(timer);
        expire();
      }
    };
    timer = setInterval(updateRemaining, 1000);
    updateRemaining();
    return () => clearInterval(timer);
  }, [deadline, phase, exam.id, token, onComplete]);

  async function startExam() {
    setBusy(true);
    setError("");
    try {
      const start = await api(`/ujian/${exam.id}/start`, {
        method: "POST",
        token,
      });
      const [details, resultResponse] = await Promise.all([
        api(`/ujian/${exam.id}`, { token }),
        api(`/ujian/${exam.id}/hasil-saya`, { token }),
      ]);
      const savedAnswers = Object.fromEntries(
        (resultResponse.data?.jawaban || []).map((answer) => [
          answer.soal_id,
          answer.opsi_soal_id || answer.jawaban_essay || "",
        ]),
      );
      setExamData(details.data);
      setAnswers(savedAnswers);
      setDeadline(
        start.data?.batas_waktu
          ? new Date(start.data.batas_waktu).getTime()
          : null,
      );
      setPhase("taking");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveAnswer(question, answer) {
    setAnswers((current) => ({ ...current, [question.id]: answer }));
    const isChoice = question.jenis === "pilihan_ganda";
    setBusy(true);
    setError("");
    try {
      await api(`/ujian/${exam.id}/jawaban/${question.id}`, {
        method: "PUT",
        token,
        body: isChoice
          ? { opsi_soal_id: Number(answer) }
          : { jawaban_essay: answer },
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function finishExam() {
    if (isFinishing.current) return;
    isFinishing.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await api(`/ujian/${exam.id}/finish`, {
        method: "POST",
        token,
      });
      setResult(response.data);
      setPhase("result");
      onComplete(response.message || "Ujian berhasil dikumpulkan.");
    } catch (requestError) {
      isFinishing.current = false;
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const questions = examData?.soal || [];
  const question = questions[questionIndex];
  const minutesLeft =
    remaining === null
      ? null
      : `${Math.floor(remaining / 60)
          .toString()
          .padStart(2, "0")}:${(remaining % 60).toString().padStart(2, "0")}`;

  return (
    <div
      className="modal-backdrop exam-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className={`exam-modal ${phase === "taking" ? "exam-modal-taking" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="exam-modal-title"
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">{exam.kelas?.nama || "UJIAN KELAS"}</p>
            <h2 id="exam-modal-title">{exam.judul}</h2>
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
        {error && (
          <div className="alert alert-error modal-alert" role="alert">
            {error}
          </div>
        )}
        {phase === "loading" && (
          <div className="loading-state">
            <span className="spinner" />
            Memeriksa status ujian…
          </div>
        )}
        {phase === "result-hidden" && (
          <div className="exam-intro">
            <p>Ujian sudah selesai. Hasilnya belum dibuka oleh pengajar.</p>
          </div>
        )}
        {phase === "result" && result && (
          <div className="exam-result-summary">
            <span className="question-number">HASIL UJIAN</span>
            <strong>
              {result.status === "menunggu_penilaian"
                ? "Menunggu penilaian esai"
                : exam.tampilkan_hasil === false
                  ? "Ujian dikumpulkan"
                  : `${result.skor ?? 0} / ${result.skor_maks ?? 0} poin`}
            </strong>
            <p>
              {result.status === "menunggu_penilaian"
                ? "Nilai akhir akan tersedia setelah pengajar menilai semua jawaban esai."
                : exam.tampilkan_hasil === false
                  ? "Pengajar belum membuka hasil ujian."
                  : `Selesai ${formatDate(result.selesai_at, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}`}
            </p>
          </div>
        )}
        {phase === "intro" && (
          <div className="exam-intro">
            <p>
              {exam.text ||
                "Baca setiap soal dengan teliti sebelum mengirimkan jawaban."}
            </p>
            <div className="exam-facts">
              <span>
                <Icon name="clock" size={16} />
                {exam.durasi_menit
                  ? `${exam.durasi_menit} menit`
                  : "Tanpa batas waktu"}
              </span>
              {exam.waktu_mulai && (
                <span>
                  <Icon name="calendar" size={16} />
                  Dimulai {formatDate(exam.waktu_mulai)}
                </span>
              )}
              {exam.waktu_selesai && (
                <span>
                  <Icon name="calendar" size={16} />
                  Berakhir {formatDate(exam.waktu_selesai)}
                </span>
              )}
            </div>
            {result?.status === "berlangsung" && (
              <p>
                Anda memiliki ujian yang belum selesai. Lanjutkan untuk
                melanjutkan menjawab.
              </p>
            )}
            <button
              type="button"
              className="button button-primary exam-start"
              onClick={startExam}
              disabled={busy}
            >
              {busy
                ? "Menyiapkan ujian…"
                : result?.status === "berlangsung"
                  ? "Lanjutkan ujian"
                  : "Mulai ujian"}
              <Icon name="arrow" size={16} />
            </button>
          </div>
        )}
        {phase === "taking" && question && (
          <div className="exam-body">
            <div className="exam-progress">
              <span>
                Soal {questionIndex + 1} dari {questions.length}
              </span>
              {minutesLeft !== null && (
                <strong className={remaining < 60 ? "time-warning" : ""}>
                  <Icon name="clock" size={15} />
                  {minutesLeft}
                </strong>
              )}
            </div>
            <div className="exam-progress-bar">
              <span
                style={{
                  width: `${((questionIndex + 1) / questions.length) * 100}%`,
                }}
              />
            </div>
            <div className="exam-question">
              <span className="question-number">SOAL {questionIndex + 1}</span>
              <h3>{question.soal}</h3>
              <span className="question-points">{question.bobot} poin</span>
            </div>
            {question.jenis === "pilihan_ganda" ? (
              <div className="answer-options">
                {(question.opsi || []).map((option) => (
                  <button
                    key={option.id}
                    className={`answer-option ${String(answers[question.id]) === String(option.id) ? "answer-selected" : ""}`}
                    onClick={() => saveAnswer(question, option.id)}
                    disabled={busy}
                  >
                    <span className="option-label">{option.label}</span>
                    <span>{option.teks}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="essay-answer">
                <label className="field">
                  <span>Jawaban Anda</span>
                  <textarea
                    rows="7"
                    value={answers[question.id] || ""}
                    onChange={(event) =>
                      setAnswers((current) => ({
                        ...current,
                        [question.id]: event.target.value,
                      }))
                    }
                  />
                </label>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() =>
                    saveAnswer(question, answers[question.id] || "")
                  }
                  disabled={busy}
                >
                  Simpan jawaban
                </button>
              </div>
            )}
            <div className="exam-footer">
              <button
                type="button"
                className="button button-secondary"
                onClick={() =>
                  setQuestionIndex((index) => Math.max(0, index - 1))
                }
                disabled={questionIndex === 0 || busy}
              >
                Sebelumnya
              </button>
              {questionIndex < questions.length - 1 ? (
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() =>
                    setQuestionIndex((index) =>
                      Math.min(questions.length - 1, index + 1),
                    )
                  }
                >
                  Berikutnya <Icon name="arrow" size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  className="button button-primary"
                  onClick={finishExam}
                  disabled={busy}
                >
                  {busy ? "Mengirim…" : "Kumpulkan ujian"}
                </button>
              )}
            </div>
          </div>
        )}
        {phase === "taking" && !question && (
          <EmptyState
            title="Soal belum tersedia"
            description="Hubungi pengajar untuk informasi lebih lanjut."
          />
        )}
      </section>
    </div>
  );
}
