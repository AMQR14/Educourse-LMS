import {
  ClassMembersPanel,
  EmptyState,
  ExamRow,
  Icon,
  MaterialRow,
  PageHeading,
  TaskRow,
} from "../components/PageComponents";

export default function ClassDetailPage({
  course = {},
  content = { tasks: [], materials: [], exams: [] },
  role = "siswa",
  token = "",
  refreshKey = 0,
  tab = "overview",
  setTab = () => {},
  openView = () => {},
  setModal = () => {},
  setNotice = () => {},
  setActiveExam = () => {},
  confirmAction = () => {},
  download = () => {},
}) {
  return (
    <>
      <button className="back-link" onClick={() => openView("classes")}>
        ← Kembali ke kelas
      </button>
      <PageHeading
        eyebrow={`KODE KELAS · ${course.kode || "—"}`}
        title={course.nama}
        description={
          course.deskripsi ||
          "Ruang belajar untuk materi, tugas, dan kegiatan kelas."
        }
        actions={
          role === "guru" ? (
            <>
              <button
                className="button button-secondary"
                onClick={() => setModal({ type: "class", course })}
              >
                Edit kelas
              </button>
              <button
                className="button button-secondary"
                onClick={() =>
                  setModal({ type: "material", classId: course.id })
                }
              >
                <Icon name="upload" size={17} />
                Unggah materi
              </button>
              <button
                className="button button-primary"
                onClick={() =>
                  setModal({ type: "assignment", classId: course.id })
                }
              >
                <Icon name="plus" size={17} />
                Buat tugas
              </button>
              <button
                className="button button-primary"
                onClick={() => setModal({ type: "exam-builder", course })}
              >
                <Icon name="plus" size={17} />
                Buat ujian
              </button>
            </>
          ) : role === "admin" ? (
            <>
              <button
                className="button button-secondary"
                onClick={() => setModal({ type: "class", course })}
              >
                Edit kelas
              </button>
              <button
                className="button button-danger-quiet"
                onClick={() =>
                  confirmAction(
                    "Arsipkan kelas?",
                    `Kelas ${course.nama} akan diarsipkan dan tidak lagi tersedia.`,
                    {
                      path: `/kelas/${course.id}`,
                      success: "Kelas berhasil diarsipkan.",
                      view: "classes",
                    },
                  )
                }
              >
                Arsipkan
              </button>
            </>
          ) : (
            <button
              className="button button-danger-quiet"
              onClick={() =>
                confirmAction(
                  "Keluar dari kelas?",
                  `Anda akan keluar dari kelas ${course.nama}.`,
                  {
                    path: `/kelas/${course.id}/leave`,
                    success: "Anda telah keluar dari kelas.",
                    view: "classes",
                  },
                )
              }
            >
              Keluar dari kelas
            </button>
          )
        }
      />
      <div className="class-tabs">
        {[
          ["overview", "Ikhtisar"],
          ["assignments", "Tugas"],
          ["exams", "Ujian"],
          ["materials", "Materi"],
          ...(role === "admin" || role === "guru"
            ? [["members", "Anggota"]]
            : []),
        ].map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? "class-tab active" : "class-tab"}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "overview" && (
        <>
          <div className="class-detail-grid">
            <section className="panel class-welcome">
              <span className="class-badge">KELAS</span>
              <h2>{course.nama}</h2>
              <p>
                {course.deskripsi ||
                  "Gunakan ruang kelas ini untuk mengikuti materi dan menyelesaikan aktivitas pembelajaran."}
              </p>
              <div className="class-meta">
                <span>
                  <Icon name="people" size={16} />
                  {course.guru?.nama || "Pengajar"}
                </span>
                <span>
                  <Icon name="tasks" size={16} />
                  {content.tasks.length} tugas
                </span>
                <span>
                  <Icon name="folder" size={16} />
                  {content.materials.length} materi
                </span>
              </div>
            </section>
            <section className="panel class-shortcuts">
              <h2>{role === "guru" ? "Aktivitas kelas" : "Informasi kelas"}</h2>
              {role === "guru" ? (
                <>
                  <button
                    onClick={() =>
                      setNotice(
                        `Kode kelas: ${course.kode || "Tidak tersedia"}`,
                      )
                    }
                  >
                    <span className="shortcut-icon">
                      <Icon name="book" size={18} />
                    </span>
                    <span>
                      <strong>Bagikan kode kelas</strong>
                      <small>{course.kode || "Kode belum tersedia"}</small>
                    </span>
                    <Icon name="chevron" size={16} />
                  </button>
                  <button
                    onClick={() =>
                      setModal({ type: "assignment", classId: course.id })
                    }
                  >
                    <span className="shortcut-icon shortcut-green">
                      <Icon name="tasks" size={18} />
                    </span>
                    <span>
                      <strong>Buat tugas baru</strong>
                      <small>Atur petunjuk dan tenggat</small>
                    </span>
                    <Icon name="chevron" size={16} />
                  </button>
                  <button
                    onClick={() => setModal({ type: "exam-builder", course })}
                  >
                    <span className="shortcut-icon">
                      <Icon name="exam" size={18} />
                    </span>
                    <span>
                      <strong>Buat ujian</strong>
                      <small>Susun soal dan jadwal</small>
                    </span>
                    <Icon name="chevron" size={16} />
                  </button>
                </>
              ) : (
                <div className="class-summary">
                  <span>Kode kelas</span>
                  <strong>{course.kode || "—"}</strong>
                  <span>Pengajar</span>
                  <strong>{course.guru?.nama || "Belum ditentukan"}</strong>
                </div>
              )}
            </section>
          </div>
          <div className="class-lower-grid">
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Tugas terbaru</h2>
                  <p>Aktivitas yang dibagikan di kelas</p>
                </div>
                <button
                  className="text-link"
                  onClick={() => setTab("assignments")}
                >
                  Lihat semua <Icon name="arrow" size={15} />
                </button>
              </div>
              {content.tasks.length ? (
                content.tasks
                  .slice(0, 4)
                  .map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      onOpen={() =>
                        role === "guru"
                          ? setModal({ type: "task-submissions", task })
                          : role === "siswa" &&
                            setModal({ type: "student-task", task })
                      }
                    />
                  ))
              ) : (
                <EmptyState
                  title="Belum ada tugas"
                  description="Tugas baru akan muncul di sini."
                />
              )}
            </section>
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Materi terbaru</h2>
                  <p>Bahan belajar dari pengajar</p>
                </div>
                <button
                  className="text-link"
                  onClick={() => setTab("materials")}
                >
                  Lihat semua <Icon name="arrow" size={15} />
                </button>
              </div>
              {content.materials.length ? (
                content.materials
                  .slice(0, 4)
                  .map((material) => (
                    <MaterialRow
                      key={material.id}
                      material={material}
                      onDownload={() =>
                        download(
                          `/uploads/${material.id}/download`,
                          material.judul,
                        )
                      }
                    />
                  ))
              ) : (
                <EmptyState
                  title="Belum ada materi"
                  description="Materi yang dibagikan akan tampil di sini."
                />
              )}
            </section>
          </div>
        </>
      )}
      {tab === "assignments" && (
        <section className="panel list-panel">
          {content.tasks.length ? (
            content.tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onOpen={() =>
                  role === "guru"
                    ? setModal({ type: "task-submissions", task })
                    : role === "siswa" &&
                      setModal({ type: "student-task", task })
                }
              />
            ))
          ) : (
            <EmptyState
              title="Belum ada tugas"
              description="Tugas baru akan muncul di sini."
            />
          )}
        </section>
      )}
      {tab === "exams" && (
        <section className="panel list-panel">
          {content.exams.length ? (
            content.exams.map((exam) => (
              <ExamRow
                key={exam.id}
                exam={exam}
                onOpen={
                  role === "siswa"
                    ? () => setActiveExam(exam)
                    : role === "guru"
                      ? () => setModal({ type: "exam-results", exam })
                      : undefined
                }
              />
            ))
          ) : (
            <EmptyState
              title="Belum ada ujian"
              description="Ujian yang dibagikan di kelas akan tampil di sini."
            />
          )}
        </section>
      )}
      {tab === "materials" && (
        <section className="panel list-panel">
          {content.materials.length ? (
            content.materials.map((material) => (
              <MaterialRow
                key={material.id}
                material={material}
                onDownload={() =>
                  download(`/uploads/${material.id}/download`, material.judul)
                }
                onDelete={
                  role === "guru"
                    ? () =>
                        confirmAction(
                          "Hapus materi?",
                          `Materi ${material.judul} akan dihapus.`,
                          {
                            path: `/uploads/${material.id}`,
                            success: "Materi berhasil dihapus.",
                          },
                        )
                    : undefined
                }
              />
            ))
          ) : (
            <EmptyState
              title="Belum ada materi"
              description="Materi yang dibagikan akan tampil di sini."
            />
          )}
        </section>
      )}
      {tab === "members" && (
        <section className="panel list-panel">
          <ClassMembersPanel
            course={course}
            token={token}
            refreshKey={refreshKey}
            onRemove={(member) =>
              confirmAction(
                "Keluarkan siswa?",
                `${member.nama} akan dikeluarkan dari kelas ini.`,
                {
                  path: `/kelas/${course.id}/anggota/${member.id}`,
                  success: "Siswa berhasil dikeluarkan dari kelas.",
                },
              )
            }
          />
        </section>
      )}
    </>
  );
}
