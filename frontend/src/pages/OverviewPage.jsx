import {
  CourseCard,
  EmptyState,
  Icon,
  PageHeading,
  StatCard,
  TaskRow,
} from "../components/PageComponents";
import { formatDate } from "../utils/pageUtils";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

export default function OverviewPage({
  role = "siswa",
  user = null,
  classes = [],
  users = [],
  teachers = [],
  tasks = [],
  materials = [],
  overdueTasks = [],
  openView = () => {},
  openClass = () => {},
  setModal = () => {},
}) {
  return (
    <>
      <PageHeading
        eyebrow={formatDate(new Date(), {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).toUpperCase()}
        title={`${greeting()}, ${user?.nama?.split(" ")[0] || "kembali"}!`}
        description="Berikut ringkasan kegiatan pembelajaran Anda."
      />
      <section className="stats-grid" aria-label="Ringkasan">
        <StatCard
          label={role === "admin" ? "Total kelas" : "Kelas aktif"}
          value={classes.length}
          detail={
            role === "admin" ? "Kelas terdaftar" : "Kelas yang Anda ikuti"
          }
          icon="book"
          tone="blue"
        />
        {role === "admin" ? (
          <>
            <StatCard
              label="Total pengguna"
              value={users.length}
              detail="Akun terdaftar"
              icon="people"
              tone="green"
            />
            <StatCard
              label="Pengajar"
              value={teachers.length}
              detail="Guru terdaftar"
              icon="people"
              tone="amber"
            />
          </>
        ) : (
          <>
            <StatCard
              label={role === "guru" ? "Total tugas" : "Tugas mendatang"}
              value={tasks.length}
              detail={
                role === "guru" ? "Di semua kelas" : "Dari kelas yang diikuti"
              }
              icon="tasks"
              tone="green"
            />
            <StatCard
              label="Materi tersedia"
              value={materials.length}
              detail="Dapat dipelajari"
              icon="folder"
              tone="amber"
            />
          </>
        )}
      </section>
      <div className="dashboard-grid">
        <section className="panel course-panel">
          <div className="panel-heading">
            <div>
              <h2>{role === "admin" ? "Kelas terbaru" : "Kelas saya"}</h2>
              <p>Akses ruang belajar dan aktivitas kelas</p>
            </div>
            <button className="text-link" onClick={() => openView("classes")}>
              Lihat semua <Icon name="arrow" size={15} />
            </button>
          </div>
          {classes.length ? (
            <div className="course-grid">
              {classes.slice(0, 4).map((course, index) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  index={index}
                  onClick={() => openClass(course)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title={
                role === "siswa"
                  ? "Belum bergabung ke kelas"
                  : "Belum ada kelas"
              }
              description={
                role === "siswa"
                  ? "Masukkan kode dari guru untuk bergabung ke kelas."
                  : "Kelas yang tersedia akan muncul di sini."
              }
            />
          )}
        </section>
        <section className="panel deadline-panel">
          <div className="panel-heading">
            <div>
              <h2>{role === "guru" ? "Tugas terbaru" : "Tenggat terdekat"}</h2>
              <p>Jadwal tugas dari kelas Anda</p>
            </div>
            <button
              className="icon-button subtle-icon"
              aria-label="Lihat tugas"
              onClick={() => openView("assignments")}
            >
              <Icon name="arrow" size={17} />
            </button>
          </div>
          {overdueTasks.length ? (
            <div className="deadline-list">
              {overdueTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onOpen={() =>
                    role === "guru"
                      ? setModal({ type: "task-submissions", task })
                      : setModal({ type: "student-task", task })
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="Belum ada tugas"
              description="Tugas yang dibagikan di kelas akan tampil di sini."
            />
          )}
        </section>
      </div>
      {role === "admin" && (
        <section className="panel admin-note">
          <div className="admin-note-icon">
            <Icon name="people" size={20} />
          </div>
          <div>
            <h2>Kelola komunitas belajar</h2>
            <p>
              Atur akun guru dan siswa, serta pastikan setiap kelas memiliki
              pengajar.
            </p>
          </div>
          <button
            className="button button-secondary"
            onClick={() => openView("people")}
          >
            Kelola pengguna <Icon name="arrow" size={16} />
          </button>
        </section>
      )}
    </>
  );
}
