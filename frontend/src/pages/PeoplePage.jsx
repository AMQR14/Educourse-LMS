import { EmptyState, Icon, PageHeading } from "../components/PageComponents";
import { initials, roleLabel } from "../utils/pageUtils";

export default function PeoplePage({ users = [], search = "", setModal = () => {}, confirmAction = () => {} }) {
  const visibleUsers = users.filter((person) =>
    `${person.nama} ${person.email}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        eyebrow="ADMINISTRASI"
        title="Pengguna"
        description="Kelola akun pengajar dan siswa yang terdaftar."
        actions={
          <button
            className="button button-primary"
            onClick={() => setModal({ type: "person" })}
          >
            <Icon name="plus" size={17} />
            Tambah pengguna
          </button>
        }
      />
      <section className="panel people-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                <th>Email</th>
                <th>Peran</th>
                <th>ID sekolah</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {visibleUsers.map((person) => (
                <tr key={person.id}>
                  <td>
                    <div className="person-cell">
                      <span className="avatar avatar-small">
                        {initials(person.nama)}
                      </span>
                      <strong>{person.nama}</strong>
                    </div>
                  </td>
                  <td>{person.email}</td>
                  <td>
                    <span className={`role-tag role-${person.role}`}>
                      {roleLabel(person.role)}
                    </span>
                  </td>
                  <td>{person.nis || person.nik || "—"}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => setModal({ type: "person", person })}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="text-button danger-text"
                        onClick={() =>
                          confirmAction(
                            "Hapus pengguna?",
                            `Akun ${person.nama} akan dihapus.`,
                            {
                              path: `/users/${person.id}`,
                              success: "Pengguna berhasil dihapus.",
                            },
                          )
                        }
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {users.length === 0 && (
          <EmptyState
            title="Belum ada pengguna"
            description="Akun yang terdaftar akan muncul di sini."
          />
        )}
      </section>
    </>
  );
}
