import { Icon } from "../components/PageComponents";

export default function LoginPage({ busy = false, error = "", onSubmit = () => {} }) {
  return (
    <main className="login-page">
      <div className="login-panel">
        <a
          className="brand login-brand"
          href="/"
          aria-label="EduCourse beranda"
        >
          <span className="brand-mark">E</span>
          <span>EduCourse</span>
        </a>
        <div className="login-copy">
          <p className="eyebrow">PORTAL PEMBELAJARAN</p>
          <h1>Belajar dan mengajar, lebih terarah.</h1>
          <p>
            Masuk untuk melihat kelas, materi, tugas, dan ujian yang menjadi
            bagian dari kegiatan belajar Anda.
          </p>
        </div>
        <div className="login-footnote">Platform pembelajaran sekolah</div>
      </div>
      <div className="login-form-wrap">
        <form className="login-form" onSubmit={onSubmit}>
          <div className="login-mobile-brand">
            <span className="brand-mark">E</span>
            <span>EduCourse</span>
          </div>
          <p className="eyebrow">SELAMAT DATANG KEMBALI</p>
          <h2>Masuk ke akun Anda</h2>
          <p className="form-intro">
            Gunakan alamat email dan kata sandi yang terdaftar.
          </p>
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}
          <label className="field">
            <span>Email</span>
            <input
              name="email"
              type="email"
              placeholder="nama@sekolah.sch.id"
              autoComplete="email"
              required
            />
          </label>
          <label className="field">
            <span>Kata sandi</span>
            <input
              name="password"
              type="password"
              placeholder="Masukkan kata sandi"
              autoComplete="current-password"
              required
            />
          </label>
          <button
            type="submit"
            className="button button-primary login-submit"
            disabled={busy}
          >
            {busy ? "Memeriksa akun…" : "Masuk"}
            {!busy && <Icon name="arrow" size={18} />}
          </button>
          <p className="login-help">
            Mengalami kendala masuk? Hubungi administrator sekolah.
          </p>
        </form>
      </div>
    </main>
  );
}
