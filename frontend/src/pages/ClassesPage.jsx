import {
  CourseCard,
  EmptyState,
  Icon,
  PageHeading,
} from "../components/PageComponents";

export default function ClassesPage({
  role = "siswa",
  classes = [],
  search = "",
  openClass = () => {},
  setModal = () => {},
}) {
  return (
    <>
      <PageHeading
        eyebrow="RUANG BELAJAR"
        title="Kelas"
        description="Temukan kelas dan lanjutkan aktivitas pembelajaran."
        actions={
          role === "siswa" ? (
            <button
              className="button button-primary"
              onClick={() => setModal({ type: "join" })}
            >
              <Icon name="plus" size={17} />
              Gabung kelas
            </button>
          ) : role === "admin" ? (
            <button
              className="button button-primary"
              onClick={() => setModal({ type: "class" })}
            >
              <Icon name="plus" size={17} />
              Buat kelas
            </button>
          ) : null
        }
      />
      {classes.length ? (
        <div className="course-grid course-grid-full">
          {classes.map((course, index) => (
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
          title={search ? "Kelas tidak ditemukan" : "Belum ada kelas"}
          description={
            search
              ? "Coba kata kunci yang berbeda."
              : role === "siswa"
                ? "Gabung ke kelas menggunakan kode yang diberikan guru."
                : "Buat kelas pertama untuk memulai."
          }
        />
      )}
    </>
  );
}
