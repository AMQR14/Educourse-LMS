import {
  EmptyState,
  Icon,
  PageHeading,
  TaskRow,
} from "../components/PageComponents";

export default function AssignmentsPage({
  role = "siswa",
  classes = [],
  tasks = [],
  setModal = () => {},
  openClass = () => {},
}) {
  return (
    <>
      <PageHeading
        eyebrow="AKTIVITAS BELAJAR"
        title="Tugas"
        description={
          role === "guru"
            ? "Kelola tugas dan beri nilai pada pengumpulan siswa."
            : "Pantau tugas dan tenggat dari seluruh kelas."
        }
        actions={
          role === "guru" && (
            <button
              className="button button-primary"
              onClick={() =>
                setModal({ type: "assignment", classId: classes[0]?.id })
              }
              disabled={!classes.length}
            >
              <Icon name="plus" size={17} />
              Buat tugas
            </button>
          )
        }
      />
      <section className="panel list-panel">
        {tasks.length ? (
          tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              onOpen={() =>
                role === "siswa"
                  ? setModal({ type: "student-task", task })
                  : role === "guru"
                    ? setModal({ type: "task-submissions", task })
                    : openClass(task.kelas)
              }
            />
          ))
        ) : (
          <EmptyState
            title="Belum ada tugas"
            description="Tugas yang tersedia akan muncul di halaman ini."
          />
        )}
      </section>
    </>
  );
}
