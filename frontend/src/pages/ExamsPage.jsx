import {
  EmptyState,
  ExamRow,
  Icon,
  PageHeading,
} from "../components/PageComponents";

export default function ExamsPage({
  role = "siswa",
  classes = [],
  exams = [],
  setModal = () => {},
  setActiveExam = () => {},
}) {
  return (
    <>
      <PageHeading
        eyebrow="PENILAIAN"
        title="Ujian"
        description={
          role === "guru"
            ? "Susun ujian, tinjau hasil, dan nilai jawaban esai."
            : "Lihat jadwal ujian yang tersedia di kelas Anda."
        }
        actions={
          role === "guru" && (
            <button
              className="button button-primary"
              onClick={() =>
                setModal({ type: "exam-builder", course: classes[0] })
              }
              disabled={!classes.length}
            >
              <Icon name="plus" size={17} />
              Buat ujian
            </button>
          )
        }
      />
      <section className="panel list-panel">
        {exams.length ? (
          exams.map((exam) => (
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
            description="Ujian yang dibagikan di kelas akan muncul di sini."
          />
        )}
      </section>
    </>
  );
}
