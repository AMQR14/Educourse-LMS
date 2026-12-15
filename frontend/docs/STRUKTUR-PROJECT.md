# Struktur Project Frontend MYLMS

Inventaris ini mencatat file sumber frontend, konfigurasi, dokumentasi, serta starter Vite yang masih dipertahankan. Folder `node_modules/` berisi dependency npm dan tidak didaftarkan satu per satu.

| File/Folder | Fungsi | Keterangan |
|---|---|---|
| `src/` | Kode sumber frontend | Menampung aplikasi Next.js dan starter Vite sementara. |
| `src/app/` | Routing App Router | Folder route utama Next.js. |
| `src/app/layout.tsx` | Kerangka bersama halaman | Menetapkan bahasa dokumen, metadata, dan memuat CSS global. |
| `src/app/page.tsx` | Halaman route `/` | Welcome MYLMS dengan satu tombol Masuk menuju `/login`; tidak memuat preview dashboard atau tautan pendaftaran. |
| `src/app/login/page.tsx` | Halaman route `/login` | UI Masuk dengan email/password; akun Siswa dibuat Admin dan autentikasi menunggu API. |
| `/register` | Tidak tersedia | Route pendaftaran mandiri dihapus pada Revisi FASE 10; App Router mengembalikan 404. |
| `src/components/auth/Brand.tsx` | Identitas MYLMS bersama | Menampilkan tanda dan nama MYLMS yang menautkan kembali ke Welcome. |
| `src/components/auth/AuthNotice.tsx` | Keterangan status autentikasi | Menjelaskan bahwa autentikasi belum terhubung dan data belum dikirim/disimpan. |
| `src/app/globals.css` | Style global | Mengimpor Tailwind CSS v4 dan style dasar halaman. |
| `src/app/admin/` | Segmen route Admin | Menghasilkan `/admin`; subfolder `kelas/` menyediakan halaman kelas Admin. |
| `src/app/admin/page.tsx` | Dashboard Admin | Ringkasan aktivitas dengan empty state; menu Kelas menuju `/admin/kelas`. |
| `src/app/admin/kelas/` | Segmen route kelas Admin | Bagian dari URL `/admin/kelas`. |
| `src/app/admin/kelas/page.tsx` | Halaman Kelas Admin | Layout Admin yang memakai `AdminClassManager`; tanpa penyimpanan sebelum API tersedia. |
| `src/app/guru/` | Segmen route Guru | Menghasilkan `/guru`; subfolder `kelas/`, `materi/`, `tugas/`, dan `ujian/` menyediakan route Guru. |
| `src/app/guru/page.tsx` | Dashboard Guru | Ringkasan; menu Kelas, Materi, Tugas, dan Ujian menuju route tersedia. |
| `src/app/guru/kelas/` | Segmen route kelas Guru | Bagian dari URL `/guru/kelas`. |
| `src/app/guru/kelas/page.tsx` | Halaman Kelas Guru | Layout Guru yang memakai `TeacherClassList`; data kelas menunggu API. |
| `src/app/guru/materi/` | Segmen route Materi Guru | Bagian dari URL `/guru/materi`. |
| `src/app/guru/materi/page.tsx` | Halaman Materi Guru | Tabel materi dengan empty state; menu Ujian menuju `/guru/ujian`. |
| `src/app/guru/tugas/` | Segmen route Tugas Guru | Bagian dari URL `/guru/tugas`. |
| `src/app/guru/tugas/page.tsx` | Halaman Tugas Guru | Kerangka daftar tugas, kelas, dan tenggat dengan empty state; belum terhubung API. |
| `src/app/guru/ujian/` | Segmen route Ujian Guru | Bagian dari URL `/guru/ujian`. |
| `src/app/guru/ujian/page.tsx` | Halaman Ujian Guru | Daftar ujian per kelas dengan empty state; belum terhubung API. |
| `src/app/siswa/` | Segmen route Siswa | Menghasilkan `/siswa`; subfolder `kelas/`, `materi/`, `tugas/`, dan `ujian/` menyediakan route Siswa. |
| `src/app/siswa/page.tsx` | Dashboard Siswa | Agenda belajar; menu Kelas, Materi, Tugas, dan Ujian menuju route tersedia. |
| `src/app/siswa/kelas/` | Segmen route kelas Siswa | Bagian dari URL `/siswa/kelas`. |
| `src/app/siswa/kelas/page.tsx` | Halaman Kelas Siswa | Daftar kelas kosong dan tombol dialog Gabung di header Card; pengiriman menunggu API. |
| `src/app/siswa/materi/` | Segmen route Materi Siswa | Bagian dari URL `/siswa/materi`. |
| `src/app/siswa/materi/page.tsx` | Halaman Materi Siswa | Daftar materi dengan empty state; menu Ujian menuju `/siswa/ujian`. |
| Admin dan Materi | Batas route role | Tidak ada `src/app/admin/materi/` dan Sidebar Admin tidak menampilkan menu Materi. |
| Admin dan Tugas | Batas route role | Tidak ada `src/app/admin/tugas/` dan Sidebar Admin tidak menampilkan menu Tugas. |
| `src/app/siswa/tugas/` | Segmen route Tugas Siswa | Bagian dari URL `/siswa/tugas`. |
| `src/app/siswa/tugas/page.tsx` | Halaman Tugas Siswa | Kerangka daftar tugas dan status pengumpulan dengan empty state; belum terhubung API. |
| `src/app/siswa/ujian/` | Segmen route Ujian Siswa | Bagian dari URL `/siswa/ujian`. |
| `src/app/siswa/ujian/page.tsx` | Halaman Ujian Siswa | Daftar ujian, jadwal, dan durasi dengan empty state; belum terhubung API. |
| Admin dan Ujian | Batas route role | Tidak ada `src/app/admin/ujian/` dan Sidebar Admin tidak menampilkan menu Ujian. |
| `src/main.jsx` | Titik masuk React Vite | Dipertahankan untuk jalur migrasi sementara. |
| `src/App.jsx` | Demo bawaan Vite | Dipertahankan; bukan halaman Next.js. |
| `src/App.css` | Style demo Vite | Dipertahankan bersama file starter. |
| `src/index.css` | Style global demo Vite | Dipertahankan bersama file starter. |
| `src/assets/` | Aset demo Vite | Berisi gambar hero dan logo React/Vite. |
| `public/` | Aset publik | Berisi favicon dan ikon SVG starter. |
| `docs/` | Dokumentasi project | Modul pembelajaran, inventaris file, dan log command. |
| `docs/MODUL-PEMBELAJARAN.md` | Modul pembelajaran | Materi dan riwayat FASE 1–10, termasuk revisi aturan akun publik. |
| `docs/STRUKTUR-PROJECT.md` | Inventaris project | Daftar file/folder dan penjelasannya. |
| `docs/COMMAND-LOG.md` | Log terminal | Mencatat command yang benar-benar dijalankan, termasuk audit dan pengujian FASE 9. |
| `package.json` | Manifest npm | Dependency dan script Next.js serta script Vite sementara. |
| `package-lock.json` | Kunci dependency npm | Menjaga hasil instalasi dependency konsisten. |
| `next.config.ts` | Konfigurasi Next.js | Konfigurasi minimal dengan tipe resmi Next.js. |
| `postcss.config.mjs` | Konfigurasi PostCSS | Memuat plugin `@tailwindcss/postcss`. |
| `tsconfig.json` | Konfigurasi TypeScript | Pemeriksaan ketat, plugin Next.js, dan alias `@/*`. |
| `next-env.d.ts` | Referensi tipe Next.js | Dibuat otomatis saat Next.js menyiapkan TypeScript; jangan diedit manual. |
| `eslint.config.js` | Konfigurasi ESLint | Mengabaikan hasil build Next.js/Vite dan dependency; aturan sumber JS/JSX asal starter tetap berlaku. |
| `vite.config.js` | Konfigurasi Vite | Dipertahankan selama migrasi. |
| `index.html` | Dokumen masuk Vite | Dipertahankan untuk jalur Vite sementara. |
| `README.md` | Petunjuk frontend | Menjelaskan cara menjalankan Next.js, jalur Vite sementara, dan dokumentasi belajar. |
| `.gitignore` | Pengecualian Git | Mencakup hasil build Next.js/Vite dan dependency; file tipe Next.js tetap dapat disertakan di Git. |
| `AGENTS.md` | Petunjuk untuk agen coding | Dibuat otomatis oleh Next.js saat server dev dijalankan; bukan file fitur aplikasi. |
| `node_modules/` | Dependency terpasang | Dibuat/dikelola npm; isinya tidak ditulis tangan. |
| `node_modules/.bin/` | Shortcut executable npm | Dibuat otomatis oleh npm untuk tool dependency. |
| `.next/` | Hasil build/cache Next.js | Dibuat otomatis oleh build/server dan diabaikan Git. |
| `src/components/` | Komponen reusable | Berisi komponen antarmuka bersama; saat ini berisi layout dashboard. |
| `src/components/layout/` | Komponen susunan halaman | Memisahkan kerangka dashboard dan navigasi dari route. |
| `src/components/layout/DashboardLayout.tsx` | Kerangka dashboard | Menyusun Sidebar, Topbar, dan konten; menerima judul, daftar menu, serta `children`. |
| `src/components/layout/Sidebar.tsx` | Navigasi utama | Sidebar desktop dan drawer mobile; penanda route aktif, item tanpa halaman ditampilkan nonaktif tanpa link, drawer menutup saat navigasi/backdrop/tombol tutup. |
| `src/components/layout/Topbar.tsx` | Baris informasi halaman | Menampilkan judul dan label akun tanpa mengambil data akun sendiri. |
| `src/components/ui/` | Komponen UI umum | Komponen kecil yang dapat dipakai lintas halaman. |
| `src/components/ui/Button.tsx` | Tombol reusable | Variant primary/secondary/quiet, ukuran, atribut tombol asli, dan state disabled. |
| `src/components/classes/` | Komponen kelas per role | Memisahkan interaksi halaman kelas dari definisi route. |
| `src/components/classes/AdminClassManager.tsx` | UI pengelolaan Admin | Kerangka nama/deskripsi dan pilihan Guru; simpan/edit/hapus dan pengaturan kode menunggu API. |
| `src/components/classes/TeacherClassList.tsx` | UI daftar Guru | Empty state dan aksi salin untuk kode nyata dari API; tanpa pengelolaan kelas. |
| `src/components/classes/StudentJoinClass.tsx` | UI gabung Siswa | Dialog input kode; gabung dinonaktifkan sampai API memvalidasi kode dan memberi pratinjau. |
| `src/components/ui/Card.tsx` | Card reusable | Mendukung `headerAction`, dipakai untuk tombol Gabung Kelas. |
| `src/components/ui/Table.tsx` | Tabel reusable | Menampilkan daftar kelas atau empty state. |
| `src/components/ui/Input.tsx` | Input reusable | Input nama dan kode kelas. |
| `src/components/ui/Modal.tsx` | Dialog reusable | Dialog tambah kelas dan gabung kelas. |
| `src/components/ui/Card.tsx` | Panel konten reusable | Section sederhana dengan judul/deskripsi/aksi opsional dan children. |
| `src/components/ui/Input.tsx` | Kolom isian reusable | Label, hint/error yang terhubung aksesibel, dan atribut input native. |
| `src/components/ui/Table.tsx` | Tabel reusable | Generic row/column, caption aksesibel, empty state, dan scroll horizontal mobile. |
| `src/components/ui/Modal.tsx` | Dialog reusable | Controlled native dialog; Escape, backdrop, deskripsi, dan footer opsional. |
| `src/components/ui/ModalPreview.tsx` | Contoh dialog | Membuka Modal lokal tanpa menyimpan atau mengirim data. |

## Folder yang direncanakan, belum dibuat

Folder `src/lib/` dan `src/types/` belum dibuat karena belum ada API client atau tipe data domain yang disepakati. Folder tersebut dapat ditambahkan setelah kontrak API tersedia dan integrasi mulai dikerjakan.
# Pembaruan struktur FASE 11.1

```text
frontend/
├── .env.local                 # URL API lokal, diabaikan Git
├── .env.local.example         # contoh URL API tanpa secret
├── src/
│   ├── app/
│   │   ├── layout.tsx         # AuthProvider untuk App Router
│   │   ├── login/page.tsx     # halaman login dengan LoginForm
│   │   ├── admin/layout.tsx   # pemeriksaan role admin
│   │   ├── guru/layout.tsx    # pemeriksaan role guru
│   │   └── siswa/layout.tsx   # pemeriksaan role siswa
│   ├── components/
│   │   ├── auth/LoginForm.tsx # request login, loading, dan pesan error
│   │   ├── auth/RequireRole.tsx # guard client untuk sesi dan role
│   │   └── layout/Topbar.tsx  # nama akun dan aksi logout
│   └── lib/
│       ├── api.ts             # fetch terpusat dan ApiError
│       └── auth.tsx           # konteks user, role, token, dan sesi
└── docs/                      # modul, struktur, dan command log
```

Permintaan login mengirim JSON ke Laravel. Token Bearer berada di `sessionStorage` tab; saat aplikasi dimuat, token diverifikasi melalui `/me`. Logout memanggil `/logout`. Lihat `MODUL-PEMBELAJARAN.md` bagian FASE 11.1 untuk alur lengkap dan pertimbangan keamanan.

# Pembaruan struktur FASE 11.2

```text
src/
├── lib/
│   ├── api.ts                          # fetch JSON + unduh Blob dengan Bearer
│   └── lms.ts                          # tipe kontrak kelas, materi, tugas, ujian
├── components/
│   ├── classes/                        # admin CRUD, kode Guru, join/leave Siswa
│   ├── materials/MaterialWorkspace.tsx # list/upload/download/delete materi
│   ├── tasks/TaskWorkspace.tsx         # tugas, submission, grade, download
│   ├── exams/ExamWorkspace.tsx         # ujian, soal, attempt, hasil, grade essay
│   └── dashboard/RoleDashboard.tsx     # ringkasan Admin/Guru/Siswa dari API
└── app/                                # route role memakai layout terproteksi
```

Tidak dibuat halaman pengguna Admin karena project belum memiliki desain/route. API pengguna dipakai untuk pilihan Guru dan hitungan dashboard. API anggota kelas belum memiliki kontrol pada UI.

## Pembaruan FASE 14 — Sistem Ujian

| File/Folder | Fungsi | Keterangan |
|---|---|---|
| `src/components/exams/ExamWorkspace.tsx` | Workspace Ujian Guru/Siswa | CRUD ujian, input banyak soal bertahap, hasil/statistik/ranking Guru, grading esai, autosave attempt dan hasil pribadi Siswa. |
| `src/app/guru/ujian/page.tsx` | Route `/guru/ujian` | Layout role Guru dan workspace ujian. |
| `src/app/siswa/ujian/page.tsx` | Route `/siswa/ujian` | Layout role Siswa dan workspace pengerjaan/hasil ujian. |
| `docs/MODUL-PEMBELAJARAN.md` | Dokumentasi fitur | Menjelaskan kontrak, alur, perhitungan, dan batas API FASE 14. |
| `docs/COMMAND-LOG.md` | Riwayat verifikasi | Mencatat audit, perintah, dan hasil pemeriksaan FASE 14. |

API soal hanya membuat satu soal per request; frontend mengantrekan draft secara serial dan melaporkan status tiap soal. Tidak ada endpoint statistik atau endpoint daftar siswa yang belum pernah mulai ujian. Lihat dokumentasi modul untuk rinciannya.

### FASE 14.2

| File/Folder | Fungsi | Keterangan |
|---|---|---|
| `src/components/classes/TeacherClassList.tsx` | Daftar kelas Guru | Edit nama/deskripsi memakai PUT kelas; aksi dibatasi ke kelas dengan `guru_id` pengguna aktif; kode hanya disalin. |
| `src/components/exams/ExamWorkspace.tsx` | Workspace Ujian Guru/Siswa | Daftar dan operasi Guru dipertahankan; pengerjaan Siswa menampilkan satu soal per langkah dengan autosave dan navigasi. |

Alur attempt, timer, hasil, ranking dan grading tetap memakai kontrak API yang tersedia. API lokal tidak tersedia untuk uji runtime pada fase ini.

| `src/app/guru/ujian/[id]/soal/page.tsx` | Route `/guru/ujian/{id}/soal` | Halaman khusus Guru untuk pengelolaan soal, memakai layout dan proteksi role Guru. |
| `src/components/exams/TeacherExamQuestions.tsx` | Pengelolaan soal ujian Guru | Daftar dan form inline soal, aksi simpan draft atau publikasikan/mulai ujian. |
| `src/components/exams/ImportQuestionsExcel.tsx` | Import soal pada halaman pengelolaan soal Guru | Upload/drag-and-drop XLSX, preview yang dapat diedit, validasi, penghapusan item, template unduhan, dan kirim serial memakai endpoint soal yang tersedia. |
| `src/lib/question-text-xlsx.ts` | Parser import Excel | Membaca tabel berbasis header pada sheet Data Soal dan tetap mendukung format teks lama pada sheet Soal. |
| `public/Template_Import_Soal_Ujian_MYLMS.xlsx` | Template import utama | Template tabel baru dengan sheet Petunjuk dan Data Soal, diunduh dari panel Guru. |
| `public/Template_Import_Soal_MYLMS_Format_Teks.xlsx` | Template format lama | Tetap tersedia dan dapat diimpor untuk kompatibilitas. |
| `docs/IMPORT-EXCEL-FORMAT-TEKS.md` | Dokumentasi import Excel | Format kolom A, aturan parser/validasi, API yang digunakan, dan usulan endpoint bulk backend. |
| `tests/import-question-xlsx.test.mjs` | Uji parser import Excel | Node test untuk template baru/lama, header acak, workbook ZIP/XML, validasi, payload API, dan batas 100 soal; tidak menambah dependency. |

### Import soal Excel format teks

Route `/guru/ujian/{id}/soal` menyediakan panel import template tabel Data Soal dan format teks lama untuk ujian draft. Parser memetakan header secara nama; endpoint yang tersedia menerima satu soal sehingga pengiriman bertahap dipertahankan. Detail format dan kontrak ada di `docs/IMPORT-EXCEL-FORMAT-TEKS.md`.
| `src/components/exams/ExamWorkspace.tsx` | Daftar dan workspace ujian | Membuat draft dengan tombol lanjut kelola soal; baris draft memiliki aksi mulai ujian. |

| `src/app/siswa/ujian/[id]/page.tsx` | Route `/siswa/ujian/{id}` | Halaman detail, mulai/lanjut, pengerjaan, dan hasil ujian Siswa dengan layout role Siswa. |
| `src/components/exams/StudentExamPage.tsx` | Workspace halaman Ujian Siswa | Layout soal-jawaban kiri, navigasi/status dan kumpul kanan; autosave, countdown, resume, dan finish memakai endpoint yang ada. |
| `src/lib/lms.ts` | Formatter waktu | `parseLocalDateTime` dan `formatExamDate` menjaga jam lokal jadwal ujian dari pergeseran parsing UTC; formatter timestamp lain tetap tersedia. |
| `src/components/dashboard/RoleDashboard.tsx` | Jadwal ujian dashboard | Menggunakan formatter jadwal lokal; timestamp tugas tetap diformat umum. |
| `src/components/exams/ExamWorkspace.tsx` | Jadwal dan attempt Guru | Menggunakan format lokal untuk jadwal dan penghitung batas waktu attempt. |
| `src/components/exams/StudentExamPage.tsx` | Jadwal dan pengerjaan Siswa | Menampilkan jam jadwal/attempt konsisten dan menghitung countdown dari jam lokal API. |
| `src/lib/lms.ts` | Formatter dan normalizer jam jadwal | Mem-parse ISO API sebagai komponen jam lokal, memformat jadwal konsisten, dan mengirim waktu lokal tanpa suffix zona saat update publikasi. |
| `src/lib/lms.ts` dan `src/components/exams/ExamWorkspace.tsx` | Zona waktu jadwal ujian | Nilai datetime-local dikonversi ke ISO UTC untuk API; timestamp API ditampilkan di zona perangkat dan dipertahankan saat publikasi. Record lama perlu disimpan ulang oleh Guru untuk dinormalisasi. |
| `src/app/guru/ujian/baru/page.tsx` | Route `/guru/ujian/baru` | Form buat ujian Guru dalam halaman penuh. |
| `src/app/guru/ujian/[id]/page.tsx` | Route detail ujian Guru | Informasi, hasil, statistik/peringkat, jawaban, dan penilaian esai. |
| `src/app/guru/ujian/[id]/edit/page.tsx` | Route edit ujian Guru | Form edit informasi ujian dalam halaman penuh. |
| `src/components/exams/TeacherExamFormPage.tsx` | Form ujian Guru | Create draft dan update ujian; navigasi kembali atau lanjut soal. |
| `src/components/exams/TeacherExamDetailPage.tsx` | Detail ujian Guru | Hasil dan grading memakai API hasil Guru yang ada. |
| `src/components/exams/ExamWorkspace.tsx` | Daftar ujian | Aksi buat/detail/edit menavigasi ke halaman; daftar Siswa menampilkan status pengerjaan dari hasil milik sendiri. |
