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
