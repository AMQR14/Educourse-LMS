import {
  EmptyState,
  Icon,
  MaterialRow,
  PageHeading,
} from "../components/PageComponents";

export default function MaterialsPage({
  role = "siswa",
  classes = [],
  materials = [],
  download = () => {},
  setModal = () => {},
  confirmAction = () => {},
}) {
  return (
    <>
      <PageHeading
        eyebrow="BAHAN PEMBELAJARAN"
        title="Materi"
        description="Kumpulan bahan belajar dari kelas yang Anda ikuti."
        actions={
          role === "guru" && (
            <button
              className="button button-primary"
              onClick={() =>
                setModal({ type: "material", classId: classes[0]?.id })
              }
              disabled={!classes.length}
            >
              <Icon name="upload" size={17} />
              Unggah materi
            </button>
          )
        }
      />
      <section className="panel list-panel">
        {materials.length ? (
          materials.map((material) => (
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
            description="Materi dari pengajar akan muncul di halaman ini."
          />
        )}
      </section>
    </>
  );
}
