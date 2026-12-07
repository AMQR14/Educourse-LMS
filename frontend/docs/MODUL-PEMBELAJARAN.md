# Modul Pembelajaran Frontend MYLMS

Modul ini dikembangkan bersama project. Setiap bab menunjukkan statusnya agar materi yang belum dikerjakan tidak dianggap sebagai fitur yang sudah tersedia.

## BAB 1 — Pengenalan Project MYLMS

### Tujuan pembelajaran
- Memahami fungsi LMS dan batas tanggung jawab frontend.
- Mengenali pengguna MYLMS: admin, guru, dan siswa.

### Penjelasan materi
Learning Management System (LMS) adalah aplikasi untuk membantu kegiatan belajar, misalnya mengatur kelas, materi, tugas, dan ujian. MYLMS direncanakan untuk mendukung tiga role tersebut. Frontend bertugas menyajikan halaman dan mengirim permintaan ke API. Backend Laravel menangani autentikasi, validasi, aturan bisnis, dan penyimpanan data. Database dikelola anggota tim lain.

Pada audit FASE 0, folder frontend ternyata berisi starter React + Vite, bukan Next.js. Backend yang diperiksa belum menunjukkan route API pembelajaran atau autentikasi; karena itu halaman awal tidak berpura-pura terhubung ke API.

### Command
Belum ada command khusus untuk konsep LMS. Command audit yang dijalankan tercatat di `COMMAND-LOG.md`.

### Kode program
Belum ada kode fitur LMS. FASE 1 hanya menyiapkan halaman fondasi pada `src/app/page.tsx`.

### File dan folder
- `backend/`: pekerjaan backend Laravel, hanya dibaca saat audit.
- `frontend/`: ruang kerja frontend Next.js.
- `frontend/docs/`: modul, inventaris, dan catatan command.

### Hasil yang diharapkan
Siswa memahami pembagian pekerjaan dan tahu bahwa integrasi memerlukan endpoint backend yang benar-benar tersedia.

## BAB 2 — Persiapan Development Environment

### Tujuan pembelajaran
- Memahami peran Node.js dan npm.
- Menjalankan Next.js yang sudah tersedia di folder frontend.

### Penjelasan materi
Node.js menjalankan JavaScript di luar browser. npm mengelola dependency project dan script yang didefinisikan di `package.json`. Node.js yang tersedia saat audit adalah `v26.13.1`, sedangkan npm `11.4.1`. Dokumentasi Next.js mensyaratkan Node.js minimal 20.9.

Dependency dipasang pada project yang sudah ada, bukan dengan membuat project baru. Next.js dan Lucide React ditambahkan ke dependency aplikasi. TypeScript, tipe Node.js, Tailwind CSS, plugin PostCSS Tailwind, dan PostCSS ditambahkan sebagai dependency pengembangan. React dan React DOM yang telah ada dipertahankan.

### Command
```bash
npm.cmd install next@latest lucide-react --fetch-retries=0
npm.cmd install --save-dev typescript @types/node tailwindcss @tailwindcss/postcss postcss --fetch-retries=0
npm.cmd run dev -- --hostname 127.0.0.1
npm.cmd run build
```

`npm.cmd` dipakai karena PowerShell membatasi pemanggilan wrapper `npm.ps1` di komputer ini. `install` memperbarui `package.json`, lockfile, dan `node_modules`; `run dev` menjalankan server lokal; `run build` memeriksa dan membangun versi produksi. Instalasi dependency menggunakan jaringan dan hanya dijalankan setelah persetujuan FASE 1.

### Kode program
Script project ada di `package.json`. `dev` dan `build` kini menjalankan Next.js. Script dengan awalan `vite:` masih tersedia selama migrasi agar starter lama bisa diperiksa.

### File dan folder
- `package.json`: dependency dan script.
- `package-lock.json`: versi dependency yang dikunci npm.
- `.gitignore`: mengecualikan hasil build dan file lokal Next.js dari Git.

### Hasil yang diharapkan
Perintah `npm run dev` membuka halaman di `http://localhost:3000`; `npm run build` selesai tanpa error.

## BAB 3 — Pengenalan Next.js

### Tujuan pembelajaran
- Membedakan React, Next.js, TypeScript, dan App Router.
- Mengenal komponen server dan file TSX.

### Penjelasan materi
React adalah library untuk menyusun antarmuka dari komponen. Next.js memakai React dan menyediakan routing serta proses build aplikasi. TypeScript menambahkan pemeriksaan tipe pada JavaScript. JSX/TSX adalah sintaks untuk menulis elemen tampilan di dalam kode JavaScript/TypeScript.

Pada App Router, folder `src/app` berisi route aplikasi. `page.tsx` menjadi isi route `/`, sedangkan `layout.tsx` menjadi kerangka bersama. Komponen halaman di FASE 1 tidak memakai hook atau interaksi browser, sehingga dapat tetap menjadi Server Component (komponen yang dirender oleh Next.js di server/build). Jika kelak diperlukan interaksi browser, file terkait dapat memakai direktif `'use client'`.

### Command
```bash
npm.cmd run build
```

Build menjalankan kompilasi dan pemeriksaan TypeScript. Hasil FASE 1: berhasil, route `/` dibuat sebagai halaman statis.

### Kode program
```tsx
export default function HomePage() {
  return <main>Fondasi frontend MYLMS</main>
}
```

Fungsi halaman diekspor sebagai komponen default agar dikenali App Router. Elemen `main` menandai konten utama secara semantik. Contoh lengkap beserta komentar ada di `src/app/page.tsx`.

### File dan folder
- `src/app/page.tsx`: halaman awal.
- `src/app/layout.tsx`: elemen HTML bersama dan metadata.
- `tsconfig.json`: aturan pemeriksaan TypeScript dan alias `@/*`.
- `next.config.ts`: konfigurasi Next.js bertipe TypeScript.

### Hasil yang diharapkan
Halaman `/` tampil dengan judul MYLMS dan TypeScript memeriksa tipe saat build.

## BAB 4 — Struktur Folder Project

### Tujuan pembelajaran
- Menemukan file routing, style, konfigurasi, dan dokumentasi.
- Memahami alasan file Vite masih ada.

### Penjelasan materi
Folder `src/app` adalah sumber halaman Next.js. `src/app/globals.css` memuat Tailwind dan style dasar. Folder `docs` berisi materi dan catatan project. File Vite lama belum dihapus; perintah utama telah diarahkan ke Next.js, sedangkan script `vite:*` disimpan sementara untuk menyediakan jalur pemeriksaan lama.

### Command
```powershell
Get-ChildItem -Force
Get-ChildItem src -Recurse -File
```

Kedua command PowerShell tersebut menampilkan isi folder dan file sumber tanpa mengubahnya.

### Kode program
Konfigurasi Tailwind terdapat di `postcss.config.mjs`. Plugin `@tailwindcss/postcss` memproses CSS Tailwind v4; `@import "tailwindcss";` memuat Tailwind pada `globals.css`.

### File dan folder
Inventaris rinci dan fungsi tiap file ada di `STRUKTUR-PROJECT.md`.

### Hasil yang diharapkan
Siswa dapat menemukan peran file tanpa mencampur folder backend dengan frontend.

## BAB 5 — Pembuatan UI/UX

### Tujuan pembelajaran
Memahami cara membangun kerangka dashboard yang bisa dipakai ulang, membuat Sidebar desktop/mobile, dan menjaga halaman tetap responsif.

### Penjelasan materi
**Status: dimulai pada FASE 2.** Bagian ini baru mencakup layout utama dan Sidebar. Topbar, Button, Card reusable, Input, Table, dan Modal belum dibuat. Halaman di `/` menampilkan preview yang diberi label; tidak ada statistik, pengguna, atau data pembelajaran buatan yang tampak seperti data backend.

### Command
```powershell
npm.cmd run build
npm.cmd run lint
npm.cmd run dev -- --hostname 127.0.0.1
```

Build memeriksa kompilasi dan tipe TypeScript. Lint menjalankan aturan ESLint project. Server dev dipakai untuk memeriksa halaman pada `http://127.0.0.1:3000`.

### Kode program
#### A. `DashboardLayout`

- **Tujuan dan fungsi:** menyediakan kerangka dua area, Sidebar di sisi kiri dan konten halaman di sisi kanan. Layout ini tidak mengambil data atau menentukan role.
- **Lokasi:** `src/components/layout/DashboardLayout.tsx`.
- **Struktur kode:** menerima `children` untuk konten halaman dan `navigationItems` untuk daftar menu, kemudian menyusun keduanya di dalam container fleksibel.

```tsx
<DashboardLayout navigationItems={navigationItems} pageTitle="Ringkasan">
  <section>Konten halaman</section>
</DashboardLayout>
```

`children` bertipe `ReactNode`, sehingga halaman dapat mengirim elemen apa pun sebagai isi utama. `navigationItems` bertipe `SidebarItem[]`, agar tiap role kelak dapat memberi menu yang sesuai tanpa menggandakan kerangka. `pageTitle` wajib diisi dan diteruskan ke Topbar. Layout berisi Sidebar dan kolom utama; kolom utama menempatkan Topbar di atas `<main>`. Kelas `md:flex` menyusun dua kolom mulai breakpoint tablet/laptop; padding `<main>` memberi jarak konten.

- **Cara memakai di halaman lain:** impor `DashboardLayout`, siapkan daftar `SidebarItem`, lalu bungkus konten halaman seperti contoh di atas.
- **Cara memodifikasi:** ubah kelas elemen luar jika warna latar atau susunan ingin disesuaikan. Ubah kelas `<main>` untuk mengatur jarak konten. Pastikan `pageTitle` disetel pada setiap pemakaian. Jangan menaruh data pengguna di layout sebelum API/autentikasi tersedia.
- **Hasil yang diharapkan:** halaman baru mendapatkan kerangka dashboard konsisten dengan Sidebar yang sama.

#### B. `Sidebar` dan `SidebarNavigation`

- **Tujuan dan fungsi:** `Sidebar` menampilkan navigasi desktop dan drawer navigasi mobile. `SidebarNavigation` adalah komponen internal untuk merender merek MYLMS dan item menu, agar isi desktop/mobile seragam.
- **Lokasi:** `src/components/layout/Sidebar.tsx`.
- **Struktur kode:** `SidebarItem` menjelaskan label, nama ikon, route opsional, status nonaktif, dan label status. `iconByName` menerjemahkan nama ikon string menjadi ikon Lucide. `Sidebar` mengelola drawer melalui `useState` dan membaca route aktif melalui `usePathname`.

```tsx
const navigationItems: SidebarItem[] = [
  { label: 'Ringkasan', icon: 'dashboard', href: '/' },
  { label: 'Kelas', icon: 'classes', disabled: true, statusLabel: 'Menyusul' },
]

<Sidebar items={navigationItems} />
```

Item dengan `href` aktif dirender sebagai `Link` Next.js dan mendapat `aria-current` ketika route cocok. Item tanpa route atau dengan `disabled` dirender sebagai teks berstatus “Menyusul”, bukan tautan ke halaman kosong. Ikon dikirim dengan nama string, bukan fungsi komponen, sehingga daftar `navigationItems` dapat melewati batas Server Component ke Client Component. Direktif `'use client'` diperlukan untuk state drawer dan hook pathname. Tombol memakai atribut aksesibilitas `aria-label`, `aria-expanded`, dan `aria-controls`; drawer ditutup lewat tombol X, backdrop, atau pemilihan menu.

- **Cara memakai di halaman lain:** gunakan `DashboardLayout` agar Sidebar dan konten terpasang bersama; impor langsung `Sidebar` hanya jika perlu navigasi tanpa layout standar.
- **Cara memodifikasi:** tambahkan nama ikon ke `SidebarIconName` dan pasang ikon pada `iconByName`. Ubah label status, warna/ukuran kelas Tailwind, atau breakpoint `md:` untuk mengatur kapan versi desktop muncul. Beri `href` hanya jika route sudah tersedia.
- **Hasil yang diharapkan:** layar lebar menampilkan Sidebar menetap; layar kecil mendapat tombol menu dan drawer yang bisa dibuka/tutup.

#### C. `HomePage` dan `PreviewItem`

- **Tujuan dan fungsi:** `HomePage` adalah route `/` yang menunjukkan layout. `PreviewItem` merapikan baris keterangan kecil di dalam kartu preview.
- **Lokasi:** `src/app/page.tsx`.
- **Struktur kode:** `previewNavigation` berisi satu route aktif dan menu masa depan yang sengaja nonaktif. `HomePage` membungkus judul dan area informasi di `DashboardLayout`. `PreviewItem` menerima ikon dan label bertipe; teksnya menjelaskan kondisi UI, bukan data akun.
- **Cara memakai di halaman lain:** `HomePage` terhubung otomatis ke route `/` menurut aturan App Router. `PreviewItem` saat ini hanya dipakai di file halaman tersebut.
- **Cara memodifikasi:** ubah teks preview di halaman ini; tambahkan menu hanya setelah route ada. Hapus label preview setelah konten nyata tersedia melalui alur data yang disepakati.
- **Hasil yang diharapkan:** bentuk layout dapat dilihat tanpa memberi kesan data backend sudah terhubung.

#### D. `Topbar`

- **Tujuan:** menampilkan judul halaman dan keterangan akun secara ringkas.
- **Fungsi:** menerima judul serta label akun melalui props, menampilkan ikon akun Lucide, dan menjaga judul/label tetap terbaca pada layar sempit.
- **Lokasi:** `src/components/layout/Topbar.tsx`.
- **Penjelasan kode:** `TopbarProps` mewajibkan `title` dan menyediakan `accountLabel` opsional. Nilai awalnya “Akun belum tersambung”, sehingga tidak menyiratkan ada pengguna yang benar-benar login. Ikon diberi `aria-hidden` karena hanya hiasan; teks akun tetap menjadi keterangan yang dibaca. Padding kiri pada layar kecil memberi ruang untuk tombol menu Sidebar yang sudah ada. Komponen tidak memakai state atau API, sehingga tetap Server Component.
- **Props:** `title: string` (wajib) adalah judul halaman; `accountLabel?: string` (opsional) adalah teks akun. Pemanggil boleh memberikan label nyata setelah sumber autentikasi tersedia.
- **Cara memanggil:** ` <Topbar title="Ringkasan" accountLabel="Akun belum tersambung" /> `; dalam project pemanggilan dilakukan oleh `DashboardLayout`.
- **Cara memodifikasi:** ubah kelas header untuk jarak, warna, atau ukuran teks; ubah batas lebar `max-w-*` untuk perilaku truncate; jangan mengganti teks default dengan nama rekaan.
- **Hasil yang diharapkan:** satu baris putih sederhana di atas konten yang menampilkan judul dan status akun.

#### E. `Button`

- **Tujuan:** menyediakan gaya tombol konsisten yang dapat digunakan kembali pada form dan aksi UI.
- **Fungsi:** membungkus elemen HTML `<button>` dan meneruskan atribut bawaannya, misalnya `disabled`, `onClick`, `aria-label`, `name`, serta `type`.
- **Lokasi:** `src/components/ui/Button.tsx`.
- **Penjelasan kode:** `ButtonProps` menggabungkan atribut tombol React dengan `variant` dan `size`. `variantClasses` mengatur gaya `primary`, `secondary`, dan `quiet`; `sizeClasses` mengatur `small` dan `medium`. Komponen merangkai kelas dasar, ukuran, variasi, dan `className` tambahan. `type` default adalah `button` agar tombol di dalam form tidak tanpa sengaja mengirim form.
- **Props:** `children` adalah label/isi; `variant` opsional (`primary` default, `secondary`, `quiet`); `size` opsional (`medium` default, `small`); `className` untuk tambahan gaya; semua atribut tombol standar juga didukung.
- **Cara memanggil:** `<Button variant="primary" onClick={handleSave}>Simpan</Button>`. Untuk aksi yang belum dibuat gunakan `disabled`, seperti tombol “Fitur menyusul” pada preview.
- **Cara memodifikasi:** ubah objek `variantClasses` atau `sizeClasses` untuk mengubah seluruh tombol sejenis. Hindari mengganti warna dan ukuran satu per satu di setiap halaman.
- **Hasil yang diharapkan:** tombol punya ukuran, fokus keyboard, keadaan hover, dan tampilan disabled yang konsisten.

#### F. `Card`

- **Tujuan:** mengelompokkan informasi yang berhubungan bila pemisahan permukaan membantu pembacaan.
- **Fungsi:** menyediakan `<section>` sederhana dengan konten dan header opsional; tampilannya memakai satu border tipis, latar putih, dan sudut kecil tanpa shadow.
- **Lokasi:** `src/components/ui/Card.tsx`.
- **Penjelasan kode:** `CardProps` mewarisi atribut elemen section (termasuk `aria-label` dan `id`) serta menambahkan `children`, `title`, `description`, dan `headerAction`. `hasHeader` menentukan apakah header ditampilkan. Header hanya berisi bagian yang diberikan; konten utama selalu berada di area padding tersendiri. `className` menambahkan gaya khusus tanpa menyalin komponen.
- **Props:** `children` (wajib) adalah isi; `title`, `description`, `headerAction` opsional; `className` menambah kelas Tailwind; atribut HTML section dapat diteruskan.
- **Cara memanggil:** `<Card title="Fondasi layout" description="Pratinjau antarmuka" headerAction={<Button disabled>Segera</Button>}>Isi kartu</Card>`.
- **Cara memodifikasi:** ubah kelas dasar untuk mengatur border, radius, atau padding global. Gunakan `className` untuk kebutuhan jarak khusus halaman. Jangan menambah Card pada setiap elemen; gunakan hanya untuk kelompok informasi yang memang perlu dipisahkan.
- **Hasil yang diharapkan:** konten terkelompok dalam panel sederhana yang tetap menyesuaikan lebar layar.

#### G. `Input`

- **Tujuan:** menyajikan kolom isian dengan label dan pesan bantuan yang terkait secara aksesibel.
- **Fungsi:** membungkus `<input>` HTML dan meneruskan atribut standar seperti `type`, `name`, `value`, `onChange`, `required`, `disabled`, serta `autoComplete`.
- **Lokasi:** `src/components/ui/Input.tsx`.
- **Penjelasan kode:** `InputProps` mewajibkan `id` dan `label`; atribut input standar tetap tersedia. `hint` dan `error` mendapat ID turunan dari `id`. Daftar `describedBy` menghubungkan keterangan ke kolom melalui `aria-describedby`; `aria-invalid` menandai kondisi error. Pesan bantuan tidak ditampilkan bersamaan dengan error agar tidak membingungkan. Kelas fokus biru membantu pengguna keyboard melihat kolom yang aktif.
- **Props:** `id` (wajib dan unik), `label` (wajib), `hint`/`error` (opsional), `wrapperClassName` untuk pembungkus, `className` untuk kolom, serta semua atribut input native selain `id`.
- **Cara memanggil:** `<Input id="email" label="Email" type="email" autoComplete="email" hint="Gunakan alamat email yang terdaftar." />`. Teks di preview memakai placeholder saja dan tidak disimpan/dikirim.
- **Cara memodifikasi:** ubah kelas pada elemen input untuk warna, fokus, tinggi, atau radius. Ubah kelas pembungkus untuk jarak antarkomponen. Tetap sediakan label dan ID unik pada tiap pemakaian.
- **Hasil yang diharapkan:** kolom isian konsisten, label dapat diklik, dan bantuan/error terbaca oleh teknologi bantu.

#### H. `Table`

- **Tujuan:** menampilkan kumpulan baris dengan judul kolom yang konsisten.
- **Fungsi:** merender tabel HTML berdasarkan konfigurasi kolom dan baris bertipe. Jika tidak ada baris, tampilkan `emptyMessage` yang informatif.
- **Lokasi:** `src/components/ui/Table.tsx`.
- **Penjelasan kode:** `TableColumn<Row>` menetapkan `key`, judul `header`, fungsi `cell` untuk merender isi, dan kelas opsional. `Table<Row>` menerima `caption`, `columns`, `rows`, dan `getRowKey`. Caption tersembunyi secara visual tetapi tetap tersedia untuk pembaca layar. `scope="col"` menandai header kolom. Pembungkus `overflow-x-auto` mengizinkan scroll horizontal di HP, sementara `min-w-[32rem]` menjaga kolom tetap dapat dibaca. Ketika `rows` kosong, satu baris empty state menggantikan isi data.
- **Props:** `caption`, `columns`, `rows`, dan `getRowKey` wajib; `emptyMessage` opsional. `cell` menentukan tampilan per kolom dan `className` dapat mengatur lebar/alignment kolom.
- **Cara memanggil:** siapkan tipe baris dan `TableColumn<TipeBaris>[]`, lalu pakai `<Table caption="Daftar item" columns={columns} rows={rows} getRowKey={(row) => row.id} />`. Berikan `rows={[]}` sampai data sungguhan tersedia; hindari membuat baris akun tiruan.
- **Cara memodifikasi:** ubah konfigurasi `columns` untuk menambah/mengurutkan kolom dan kelas lebar minimal untuk kebutuhan tabel. Untuk data sungguhan, isi `rows` dari sumber yang telah disepakati; selalu berikan `getRowKey` yang stabil.
- **Hasil yang diharapkan:** tabel semantik di desktop dan dapat digeser mendatar pada layar sempit tanpa menyembunyikan kolom.

#### I. `Modal` dan `ModalPreview`

- **Tujuan:** `Modal` menyediakan dialog reusable untuk informasi/konfirmasi; `ModalPreview` hanya contoh pemakaian lokal.
- **Fungsi:** `Modal` menerima status buka dari parent dan menampilkan judul, deskripsi, isi, serta footer opsional. `ModalPreview` menyimpan status buka/tutup sementara di state React dan tidak menyimpan atau mengirim data.
- **Lokasi:** `src/components/ui/Modal.tsx` dan `src/components/ui/ModalPreview.tsx`.
- **Penjelasan kode:** `Modal` adalah Client Component karena memakai `useEffect`, `useRef`, dan `useId`. Ref menyimpan elemen `<dialog>`; effect menyinkronkan prop `isOpen` dengan `showModal()`/`close()` browser. Dialog native menyediakan perilaku fokus modal dan tombol Escape. Handler `onCancel` mencegah penutupan terpisah lalu meminta parent mengubah status; klik backdrop juga memanggil `onClose`, sedangkan klik pada isi tidak. `aria-labelledby` dan `aria-describedby` mengaitkan judul/deskripsi ke dialog. `ModalPreview` memakai `useState` untuk mengatur `isOpen` dan mengoper `onClose`.
- **Props Modal:** `isOpen` dan `onClose` wajib agar status tetap dikendalikan parent; `title` wajib; `description`, `children`, dan `footer` opsional. Jika `footer` tidak diberikan, dialog menampilkan tombol Tutup.
- **Cara memanggil:** di dalam Client Component, buat state boolean lalu gunakan `<Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Konfirmasi">Isi dialog</Modal>`. Untuk aksi tambahan, kirim tombol melalui `footer`.
- **Cara memodifikasi:** ubah kelas panel untuk lebar/radius/padding; `max-w-lg` membatasi lebar desktop, `w-[calc(100%-2rem)]` memberi margin pada HP, dan `max-h`/`overflow-y-auto` membuat isi panjang dapat digulir. Ubah label tombol Tutup jika kebutuhan produk berubah.
- **Hasil yang diharapkan:** dialog tidak memenuhi layar, dapat ditutup dengan Escape, tombol tutup, atau backdrop, dan tetap nyaman di layar kecil.

`ModalPreview` dipakai di header Card pada halaman demo untuk membuka dialog. File tersebut bukan bagian API/backend dan tidak meniru alur konfirmasi nyata.

### File dan folder
- `src/components/layout/`: komponen layout yang bisa dipakai ulang.
- `src/components/layout/DashboardLayout.tsx`: pembungkus Sidebar dan area konten.
- `src/components/layout/Sidebar.tsx`: navigasi desktop/mobile dan helper internal.
- `src/components/layout/Topbar.tsx`: judul halaman dan keterangan akun.
- `src/components/ui/`: komponen antarmuka umum.
- `src/components/ui/Button.tsx`: tombol reusable dengan variant dan size.
- `src/components/ui/Card.tsx`: panel informasi reusable dengan header opsional.
- `src/components/ui/Input.tsx`: kolom isian berlabel dengan bantuan/error aksesibel.
- `src/components/ui/Table.tsx`: tabel generik dengan empty state dan scroll horizontal.
- `src/components/ui/Modal.tsx`: dialog native terkontrol dengan dukungan Escape.
- `src/components/ui/ModalPreview.tsx`: tombol demo lokal untuk membuka Modal.
- `src/app/page.tsx`: contoh pemakaian layout pada route utama.

### Hasil yang diharapkan
Halaman menampilkan kerangka dashboard responsif. Menu tanpa route tidak aktif dan setiap konten contoh diberi label preview.

## BAB 6 — Sistem Routing

### Tujuan pembelajaran
Memahami hubungan folder App Router, halaman, layout, dan navigasi.

### Penjelasan materi
**Status: route dashboard dan halaman Kelas, Materi, Tugas, serta Ujian tersedia sesuai role.** App Router membaca setiap folder di `src/app/` sebagai segmen URL yang memiliki `page.tsx`. `src/app/page.tsx` menjadi `/`; folder `admin/`, `guru/`, dan `siswa/` masing-masing membentuk dashboard. Folder `kelas/page.tsx` menyediakan route kelas tiap role. Halaman Materi dan Tugas hanya tersedia untuk Guru/Siswa. Halaman Ujian hanya tersedia di `/guru/ujian` dan `/siswa/ujian`; route `/admin/ujian` memang tidak dibuat.

`DashboardLayout` menerima `navigationItems` dari tiap halaman. Daftar Admin menyediakan Ringkasan dan Kelas; Pengguna masih nonaktif dan Admin tidak memiliki menu Materi, Tugas, atau Ujian. Daftar Guru dan Siswa menyediakan Ringkasan, Kelas, Materi, Tugas, dan Ujian. Properti `href` hanya diberikan pada menu yang halamannya tersedia; item lainnya menggunakan `disabled: true` dan tampil sebagai teks berstatus “Menyusul”. Dengan pola ini, menu yang belum dibuat bukan link yang dapat membawa pengguna ke halaman kosong.

`Sidebar` adalah Client Component karena perlu membaca alamat aktif melalui `usePathname()` dan mengatur drawer mobile memakai `useState()`. Link yang alamatnya sama dengan path sekarang menerima `aria-current="page"` dan penanda latar biru muda. Tampilan desktop memakai breakpoint `md:flex`, sedangkan tombol dan drawer mobile memakai `md:hidden`. Kedua tampilan memakai daftar menu yang sama. Di mobile, tautan yang dipilih, tombol X, atau backdrop menutup drawer; `aria-expanded` memberi informasi status drawer pada tombol pemicu.

### Command
`npm.cmd run build` memeriksa kompilasi Next.js dan TypeScript serta menampilkan daftar route. `npm.cmd run lint` menjalankan ESLint. `npx.cmd tsc --noEmit` memeriksa tipe TypeScript tanpa membuat berkas output. Route lokal dapat diperiksa dengan request HTTP ke server development yang sedang berjalan.

### Kode program
Route Admin, Guru, dan Siswa masing-masing memakai `DashboardLayout` serta mengirim daftar menu role mereka. Pada `Sidebar.tsx`, `isActive` membandingkan `currentPath` dengan `item.href`; cabang `Link` hanya dirender jika item memiliki `href` dan tidak disabled. Cabang lain merender `<div aria-disabled="true">`, sehingga menu rencana tidak memiliki perilaku navigasi. Drawer menggunakan state lokal dan callback `onNavigate`/`onClose` untuk menutup panel.

### File dan folder
`src/app/` berisi route halaman; `src/app/admin/`, `src/app/guru/`, dan `src/app/siswa/` berisi dashboard sesuai role. `src/components/layout/Sidebar.tsx` mengatur link aktif, menu disabled, dan navigasi desktop/mobile. `src/components/layout/DashboardLayout.tsx` menyatukan Sidebar, Topbar, dan konten.

### Hasil yang diharapkan
Build mencantumkan `/`, `/admin`, `/guru`, dan `/siswa`. Saat ini masing-masing route menghasilkan HTTP 200. Ringkasan mengarah ke dashboard role yang sesuai, hanya route yang tersedia yang menjadi link, dan pada layar kecil navigasi memakai drawer yang dapat dibuka serta ditutup. Pemeriksaan tampilan langsung pada ukuran viewport desktop/mobile perlu dilakukan saat browser tersedia; pada sesi ini pemeriksaan responsif dilakukan melalui class breakpoint dan perilaku di kode.

## BAB 7 — Sistem Autentikasi Frontend

### Tujuan pembelajaran
Memahami halaman login, status sesi, proteksi role, dan logout.

### Penjelasan materi
**Belum dikerjakan.** Audit belum menemukan endpoint API autentikasi. Frontend belum menyimpan token atau mengklaim sesi pengguna aktif. Mekanisme autentikasi harus mengikuti kontrak backend yang dikonfirmasi tim.

### Command
Belum ada.

### Kode program
Belum ada.

### File dan folder
Halaman dan helper autentikasi belum dibuat.

### Hasil yang diharapkan
Fitur dibuat setelah kontrak login, cara penyimpanan sesi, dan respons role diketahui.

## BAB 8 — Integrasi API Laravel

### Tujuan pembelajaran
Memahami HTTP request, metode GET/POST/PUT/PATCH/DELETE, respons, loading, dan error.

### Penjelasan materi
**Belum dikerjakan.** Tidak ditemukan `routes/api.php` atau endpoint JSON fitur pembelajaran pada audit. Nama field ERD tidak otomatis menjadi kontrak JSON. API client baru dibuat setelah endpoint dan format respons dikonfirmasi backend.

### Command
Belum ada.

### Kode program
Belum ada request API.

### File dan folder
`src/lib/` dapat menjadi tempat API client pada tahap integrasi, setelah kontrak tersedia.

### Hasil yang diharapkan
Semua request memakai endpoint yang benar-benar ada dan menangani loading serta error.

## BAB 9 — Dashboard Berdasarkan Role

### Tujuan pembelajaran
Memahami pembuatan route dashboard Admin, Guru, dan Siswa dengan kerangka serta komponen yang digunakan bersama.

### Penjelasan materi
**Status: halaman UI selesai; autentikasi dan data belum terhubung.** App Router memakai folder sebagai segmen URL: `src/app/admin/page.tsx` menjadi `/admin`, `src/app/guru/page.tsx` menjadi `/guru`, dan `src/app/siswa/page.tsx` menjadi `/siswa`. Ketiga halaman adalah Server Component karena tidak memakai state browser atau handler interaksi.

Route tersebut hanya menampilkan rancangan antarmuka berdasarkan role. Halaman tidak memeriksa identitas, tidak melindungi akses, dan tidak menunjukkan bahwa pengguna benar-benar memiliki role tersebut. Topbar tetap memakai label akun “Akun belum tersambung”. Setiap Table mendapat `rows={[]}` dan menampilkan pesan kosong. Jangan mengisi nilai contoh atau membuat endpoint sendiri.

Semua halaman menggunakan satu `DashboardLayout`, yang menempatkan Sidebar, Topbar, dan konten. Setiap page memberikan `pageTitle` serta `navigationItems` yang berbeda. Menu ke fitur yang belum dibuat diberi `disabled: true`, sehingga Sidebar tidak membuat tautan ke halaman kosong. Isi halaman memakai satu Card dengan Table untuk menjaga tampilan ringkas. Tidak ada grafik atau kartu statistik.

#### Dashboard Admin

- **File/route:** `src/app/admin/page.tsx` → `/admin`.
- **Fungsi:** menyiapkan area “Aktivitas terbaru” untuk ringkasan aktivitas sistem.
- **Struktur kode:** `AdminActivityRow` menjelaskan bentuk baris jika kelak ada data; `navigationItems` menentukan menu role Admin; `activityColumns` mengatur judul dan isi kolom; `AdminDashboardPage` menyusun layout, keterangan belum ada data, Card, dan Table dengan `rows={[]}`.
- **Komponen yang digunakan:** `DashboardLayout`, `Sidebar` melalui `DashboardLayout`, `Topbar` melalui `DashboardLayout`, `Card`, dan `Table`.
- **Cara mengembangkan:** setelah kontrak API aktivitas diberikan backend, buat pemetaan response ke `AdminActivityRow`, lalu isi prop `rows`. Menu Kelas kini membuka `/admin/kelas`; Pengguna tetap nonaktif sampai halaman tersedia.

#### Dashboard Guru

- **File/route:** `src/app/guru/page.tsx` → `/guru`.
- **Fungsi:** menyiapkan daftar “Tugas untuk diperiksa” untuk kegiatan guru.
- **Struktur kode:** `TeacherTaskRow` menjadi tipe baris, `navigationItems` menyediakan menu Guru, `taskColumns` mengatur kolom Tugas dan Kelas, dan `TeacherDashboardPage` merender Card/Table kosong.
- **Komponen yang digunakan:** komponen layout yang sama, Card, dan Table.
- **Cara mengembangkan:** setelah endpoint pengumpulan tugas dan format response dikonfirmasi backend, petakan datanya ke `TeacherTaskRow`. Menu Kelas membuka `/guru/kelas`, sedangkan menu lain tetap nonaktif sampai route tersedia.

#### Dashboard Siswa

- **File/route:** `src/app/siswa/page.tsx` → `/siswa`.
- **Fungsi:** menyiapkan area “Agenda belajar” bagi kegiatan dan jadwal siswa.
- **Struktur kode:** `StudentAgendaRow` menjadi tipe baris, `navigationItems` menyediakan menu Siswa, `agendaColumns` mengatur kolom Kegiatan dan Jadwal, dan `StudentDashboardPage` merender Card/Table kosong.
- **Komponen yang digunakan:** komponen layout yang sama, Card, dan Table.
- **Cara mengembangkan:** setelah endpoint kelas/tugas/ujian dan bentuk respons diketahui, petakan agenda ke `StudentAgendaRow`. Menu Kelas membuka `/siswa/kelas`; hindari menambahkan jadwal contoh yang tampak seperti jadwal nyata.

### Props dan pemanggilan komponen
Contoh pola yang sama pada setiap halaman:

```tsx
<DashboardLayout navigationItems={navigationItems} pageTitle="Dashboard Admin">
  <Card title="Aktivitas terbaru" description="Data akan tampil saat tersedia.">
    <Table
      caption="Aktivitas terbaru"
      columns={activityColumns}
      rows={[]}
      getRowKey={(row) => `${row.activity}-${row.time}`}
      emptyMessage="Belum ada aktivitas untuk ditampilkan."
    />
  </Card>
</DashboardLayout>
```

`pageTitle` mengisi judul Topbar, `navigationItems` bertipe `SidebarItem[]`, `Card` mengelompokkan isi, dan `Table` menerima tipe kolom/baris, caption aksesibel, kunci baris stabil, serta pesan empty state. Ganti nama tipe/kolom sesuai kontrak data yang kelak tersedia; jangan mengubah isi response backend dengan asumsi.

### Command
```powershell
npm.cmd run build
npm.cmd run lint
```

Build Next.js mengompilasi route dan memeriksa TypeScript. Lint menjalankan aturan ESLint yang tersedia. Route diuji dengan permintaan HTTP lokal. Detail command dan hasil aktual dicatat di `COMMAND-LOG.md`.

### Kode program
Kode halaman lengkap berada pada ketiga file `src/app/{admin,guru,siswa}/page.tsx`. Komponen bersama tidak diduplikasi atau diubah.

### File dan folder
- `src/app/admin/page.tsx`: Dashboard Admin dan tabel aktivitas kosong.
- `src/app/guru/page.tsx`: Dashboard Guru dan tabel tugas kosong.
- `src/app/siswa/page.tsx`: Dashboard Siswa dan tabel agenda kosong.
- Ketiga halaman memakai `src/components/layout/` dan `src/components/ui/` yang sudah ada.

### Hasil yang diharapkan
Route `/admin`, `/guru`, dan `/siswa` menampilkan struktur ringkasan yang konsisten, role-specific, dan tanpa data palsu. Pada tahap ini route belum memiliki proteksi role atau data API.

## BAB 10 — Fitur Pembelajaran

### Tujuan pembelajaran
Memahami halaman kelas, materi, tugas, ujian, dan hasil ujian.

### Penjelasan materi
Pengembangan fitur pembelajaran dimulai dari halaman kelas untuk tiga role. Halaman ini menyiapkan tempat daftar kelas tanpa menganggap endpoint atau data kelas sudah tersedia.

### FASE 5 — Halaman Kelas

#### Tujuan pembelajaran
Membuat route bertingkat dengan App Router, menggunakan kembali layout dan komponen UI, membedakan kebutuhan tampilan berdasarkan role, serta menyajikan empty state tanpa mengarang data.

#### Fungsi halaman
- **Admin — `/admin/kelas`:** area untuk memantau daftar seluruh kelas. Tabel menyiapkan kolom Nama kelas, Guru, dan Kode.
- **Guru — `/guru/kelas`:** area untuk melihat kelas yang diampu. Tabel menyiapkan kolom Nama kelas, Deskripsi, dan Kode.
- **Siswa — `/siswa/kelas`:** area untuk melihat kelas yang diikuti. Tabel menyiapkan kolom Nama kelas, Guru, dan Deskripsi.

Ketiga halaman saat ini hanya menyediakan kerangka UI. Baris tabel tetap kosong dan pesan empty state menjelaskan bahwa data belum tersedia. Tidak ada tombol tambah/edit, form, autentikasi, atau API palsu karena belum ada kontrak API yang dikonfirmasi.

#### Struktur dan cara kerja kode
Setiap `page.tsx` memiliki empat bagian: tipe baris UI, konfigurasi menu `SidebarItem[]`, konfigurasi kolom `TableColumn<T>[]`, dan komponen halaman. Tipe baris menerangkan bentuk data yang dibutuhkan tampilan; tipe itu bukan bukti bahwa response backend pasti sama. Saat API tersedia, buat pemetaan response yang disetujui backend ke tipe tampilan tersebut.

Komponen halaman adalah Server Component karena tidak memakai state browser. `DashboardLayout` menerima `pageTitle`, `navigationItems`, dan isi halaman, lalu menampilkan Sidebar, Topbar, serta area konten. Satu `Card` mengelompokkan tabel. Komponen `Table` membuat header semantik dan menerima `rows={[]}`, sehingga komponen yang sama menampilkan `emptyMessage`. `getRowKey` memakai `id` sebagai kunci baris yang stabil ketika data kelak tersedia.

Contoh pola konfigurasi tabel:

```tsx
const classColumns: TableColumn<ClassRow>[] = [
  { key: 'name', header: 'Nama kelas', cell: (row) => row.name },
]

<Table
  caption="Daftar kelas"
  columns={classColumns}
  emptyMessage="Belum ada kelas untuk ditampilkan."
  getRowKey={(row) => row.id}
  rows={[]}
/>
```

`caption` menjelaskan tabel kepada pembaca layar. `columns` mengatur judul dan isi sel. `rows` adalah sumber baris, dan `getRowKey` memberi identitas stabil. Pesan kosong dapat disesuaikan dengan konteks role.

#### Komponen yang digunakan
- `DashboardLayout`: kerangka yang menjaga susunan Sidebar, Topbar, dan konten konsisten.
- `Sidebar`: menu Ringkasan dan Kelas diarahkan ke route role masing-masing; menu fitur lain tetap nonaktif.
- `Topbar`: menampilkan judul dari prop `pageTitle` melalui `DashboardLayout`.
- `Card`: memberi satu panel konten untuk daftar kelas.
- `Table`: menampilkan kolom dan empty state serta tetap dapat digulir mendatar di layar sempit.

Button dan Input tidak digunakan karena belum ada aksi atau pencarian nyata yang dapat disambungkan. Menampilkan kontrol yang belum bekerja akan membingungkan pengguna.

#### File dan folder
- `src/app/admin/kelas/page.tsx`: daftar kelas untuk pemantauan Admin.
- `src/app/guru/kelas/page.tsx`: daftar kelas yang diampu Guru.
- `src/app/siswa/kelas/page.tsx`: daftar kelas yang diikuti Siswa.
- `src/app/admin/page.tsx`, `src/app/guru/page.tsx`, `src/app/siswa/page.tsx`: menu Kelas pada masing-masing dashboard diaktifkan ke route baru.
- Folder `kelas/` di bawah setiap folder role membentuk segmen route; nama file `page.tsx` membuat route dapat dibuka.

#### Cara memodifikasi dan melanjutkan
Untuk mengganti susunan tabel, ubah tipe baris dan `classColumns` di halaman role terkait. Untuk mengganti pesan tanpa data, ubah `emptyMessage` atau deskripsi Card. Untuk menambah aksi, pastikan alur dan endpoint sudah tersedia dahulu, lalu gunakan komponen Button/Input yang sudah ada. Setelah backend memberi kontrak API, petakan respons ke tipe tampilan, tambahkan loading/error state, dan isi `rows` dari data tersebut. Jangan memakai nama kolom ERD sebagai asumsi format JSON.

#### Command
`npm.cmd run build` mengompilasi aplikasi, memeriksa TypeScript, dan menampilkan daftar route. `npm.cmd run lint` memeriksa aturan ESLint. `npx.cmd tsc --noEmit` memeriksa tipe secara langsung. Untuk uji route, jalankan hasil build dengan `npm.cmd run start -- --hostname 127.0.0.1 --port 3012`, lalu kirim request HTTP ke ketiga alamat.

#### Hasil implementasi dan pengujian
Build, lint, dan pemeriksaan TypeScript berhasil. Build mendaftarkan `/admin/kelas`, `/guru/kelas`, dan `/siswa/kelas`; ketiga route merespons HTTP 200, menampilkan judul yang sesuai, penanda menu aktif, serta empty state. Pemeriksaan kode menemukan breakpoint desktop/mobile Sidebar dan scroll horizontal Table. Browser untuk pemeriksaan screenshot tidak tersedia di lingkungan kerja ini.

### FASE 6 — Halaman Materi

#### Tujuan pembelajaran
Membuat halaman materi role Guru dan Siswa, menggunakan kembali layout dan tabel, serta membedakan dengan jelas tampilan yang sudah ada dari aksi yang menunggu API.

#### Fungsi halaman
- **Guru — `/guru/materi`:** menyiapkan daftar materi yang dibuat, dengan kolom Judul materi, Kelas, dan Deskripsi. Pengelolaan tambah, edit, hapus, dan pengelompokan berdasarkan kelas belum berfungsi karena sumber data/API belum tersedia.
- **Siswa — `/siswa/materi`:** menyiapkan daftar materi dari kelas yang diikuti, dengan kolom Judul materi, Kelas, dan Informasi. Membuka atau mempelajari materi belum berfungsi sebelum daftar serta berkas/isi materi tersedia.
- **Admin:** tidak memiliki halaman `/admin/materi` dan tidak menampilkan menu Materi di Sidebar Admin.

#### Struktur dan cara kerja kode
Kedua file halaman mendefinisikan tipe baris tampilan (`TeacherMaterialRow` atau `StudentMaterialRow`), daftar `navigationItems`, konfigurasi kolom `TableColumn<T>[]`, lalu komponen halaman. Tipe baris hanya menjadi rancangan untuk tampilan, bukan kontrak JSON backend. `rows={[]}` membuat `Table` memperlihatkan empty state yang menyebut sumber data belum tersambung. `getRowKey` memakai `id` sebagai kunci yang stabil jika data nyata nanti dipetakan.

Halaman tetap berupa Server Component dan memakai `DashboardLayout` untuk Sidebar, Topbar, serta konten. Satu `Card` merangkum daftar materi dan satu `Table` menyiapkan informasi per baris. Tidak ada tombol aksi, formulir, atau tautan buka materi yang berpura-pura sudah berfungsi. Menu Materi di Sidebar hanya aktif pada navigasi Guru dan Siswa; menu materi Admin sengaja tidak ditambahkan.

#### Komponen yang digunakan
- `DashboardLayout`: menerima `pageTitle` dan `navigationItems` role.
- `Sidebar`: menyediakan Ringkasan, Kelas, dan Materi untuk Guru/Siswa; Admin tetap tanpa menu Materi.
- `Topbar`: menampilkan judul “Materi Guru” atau “Materi Siswa”.
- `Card`: memberi satu panel sederhana untuk daftar.
- `Table`: menampilkan judul kolom dan empty state; tabel dapat digulir mendatar di layar kecil.

Button dan Input tidak digunakan karena belum ada operasi yang dapat disambungkan ke API.

#### File dan routing
- `src/app/guru/materi/page.tsx` → `/guru/materi`.
- `src/app/siswa/materi/page.tsx` → `/siswa/materi`.
- `src/app/guru/page.tsx` dan `src/app/guru/kelas/page.tsx` mengaktifkan tautan Materi ke `/guru/materi`.
- `src/app/siswa/page.tsx` dan `src/app/siswa/kelas/page.tsx` mengaktifkan tautan Materi ke `/siswa/materi`.
- Tidak ada folder atau halaman `src/app/admin/materi/`; file navigasi Admin juga tidak memuat item Materi.

#### Cara mengembangkan
Untuk mengubah kolom Guru/Siswa, ubah tipe baris dan konfigurasi `materialColumns` pada halaman role terkait. Untuk menambahkan aksi Guru, tunggu endpoint tambah/edit/hapus dan aturan kelas dari backend, lalu implementasikan loading/error state serta aksi nyata dengan komponen UI yang tersedia. Untuk membuka materi bagi Siswa, tunggu kontrak endpoint/berkas dan aturan aksesnya; baru tambahkan navigasi ke detail atau pemutar materi. Jangan membuat endpoint, isi, kelas, atau materi contoh.

#### Command
`npm.cmd run build` memeriksa kompilasi, TypeScript, dan daftar route. `npm.cmd run lint` menjalankan ESLint. `npx.cmd tsc --noEmit` memeriksa tipe tanpa output. Server build lokal dapat dijalankan dengan `npm.cmd run start -- --hostname 127.0.0.1 --port 3012` untuk pengujian HTTP.

#### Hasil implementasi dan pengujian
Build, lint, dan TypeScript berhasil. Build mendaftarkan `/guru/materi` dan `/siswa/materi`, tanpa route `/admin/materi`. Pengujian route juga memeriksa judul, empty state, penanda menu aktif, serta tautan Materi dari dashboard Guru/Siswa. Tidak ada aksi pengelolaan atau membuka materi yang dijalankan karena API belum tersedia.

### FASE 7 — Halaman Tugas

#### Tujuan pembelajaran
Menyusun route Tugas untuk Guru dan Siswa, menggunakan kembali komponen halaman, serta membedakan kerangka tampilan dari fitur yang benar-benar sudah berjalan.

#### Fungsi halaman
- **Guru — `/guru/tugas`:** menyiapkan daftar tugas yang dikelola Guru, termasuk rancangan kolom judul, kelas, dan tenggat. Form untuk membuat/mengedit, aksi hapus, dan penyimpanan tugas belum dibuat.
- **Siswa — `/siswa/tugas`:** menyiapkan daftar tugas dari kelas yang diikuti dengan judul, kelas, tenggat, dan status pengumpulan. Detail tugas, pengumpulan jawaban, serta perubahan status belum dibuat.
- **Admin:** tidak memiliki halaman `/admin/tugas` atau menu Tugas.

#### Struktur dan cara kerja kode
Masing-masing file halaman mendefinisikan tipe baris (`TeacherTaskRow` atau `StudentTaskRow`), daftar navigasi role, konfigurasi kolom `TableColumn<T>[]`, lalu komponen halaman. Tipe-tipe tersebut merupakan rancangan data tampilan, bukan format JSON API yang sudah diketahui. `rows={[]}` membuat Table menampilkan pesan kosong bahwa sumber data belum tersedia. Kunci baris disiapkan dari `id` agar stabil saat data nyata dipetakan nanti.

Kedua halaman tetap Server Component dan menyusun `DashboardLayout` dengan satu `Card` berisi `Table`. `pageTitle` pada Topbar adalah “Tugas”. Pesan pada area konten menjelaskan tujuan halaman sesuai role. Tidak ada tombol/form/tautan detail karena API belum tersedia; tidak ada data tugas contoh.

#### Komponen yang digunakan
- `DashboardLayout`: menyatukan Sidebar, Topbar, dan area konten.
- `Sidebar`: mengaktifkan Tugas hanya untuk Guru dan Siswa; item Tugas Admin tidak ditambahkan.
- `Topbar`: menerima judul halaman “Tugas”.
- `Card`: membingkai area daftar.
- `Table`: menyiapkan kolom dan empty state yang responsif.

Button dan Input yang tersedia tidak dipakai karena aksi belum bisa disambungkan ke backend.

#### File dan routing
- `src/app/guru/tugas/page.tsx` → `/guru/tugas`.
- `src/app/siswa/tugas/page.tsx` → `/siswa/tugas`.
- `src/app/guru/page.tsx` dan `src/app/siswa/page.tsx` menautkan menu Tugas ke route masing-masing.
- `src/app/guru/kelas/page.tsx`, `src/app/guru/materi/page.tsx`, `src/app/siswa/kelas/page.tsx`, serta `src/app/siswa/materi/page.tsx` juga menautkan menu Tugas ke route yang tersedia.
- Tidak ada folder `src/app/admin/tugas/`, dan Sidebar Admin tidak menampilkan menu Tugas.

#### Cara mengembangkan
Guru nantinya memerlukan API untuk membuat, mengedit, menghapus tugas, memilih kelas tujuan, serta menyimpan judul, deskripsi, dan tenggat. Siswa memerlukan API untuk mengambil daftar/detail tugas, mengumpulkan jawaban, dan membaca status pengumpulan. Setelah kontrak API diberikan, petakan respons ke tipe UI, tambahkan loading/error state, lalu buat aksi yang benar-benar memanggil API. Jangan memakai ERD sebagai bukti bahwa endpoint atau nama field response sudah pasti.

#### Command
`npm.cmd run build` memeriksa kompilasi, tipe, dan daftar route. `npm.cmd run lint` menjalankan ESLint. `npx.cmd tsc --noEmit` memeriksa TypeScript tanpa output. Build dapat diuji melalui HTTP dengan menjalankan `npm.cmd run start -- --hostname 127.0.0.1 --port 3012`.

#### Hasil implementasi dan pengujian
Build, lint, dan TypeScript berhasil. `/guru/tugas` dan `/siswa/tugas` merespons HTTP 200 dengan judul, empty state, dan menu aktif; tautan dari dashboard, halaman Kelas, dan Materi menuju route yang sesuai. `/admin/tugas` tidak dibuat dan diuji menghasilkan HTTP 404. Tidak ada aksi pengelolaan, detail, atau pengumpulan yang diklaim berfungsi.

### FASE 8 — Halaman Ujian

#### Tujuan pembelajaran
Membuat daftar ujian untuk Guru dan Siswa, menghubungkan route pada navigasi role, dan mempertahankan empty state sampai API resmi tersedia.

#### Fungsi halaman
- **Guru — `/guru/ujian`:** menyiapkan daftar ujian dengan kolom Judul ujian, Kelas, dan Jadwal. Membuat/mengedit/menghapus ujian, memilih kelas, mengatur jadwal/durasi, mengelola soal/opsi, dan melihat hasil siswa belum berfungsi.
- **Siswa — `/siswa/ujian`:** menyiapkan daftar ujian dari kelas yang diikuti dengan kolom Ujian, Kelas, Jadwal, dan Durasi. Melihat detail, mengerjakan, mengirim jawaban, dan melihat hasil belum berfungsi.
- **Admin:** tidak memiliki halaman `/admin/ujian` atau menu Ujian.

#### Struktur dan cara kerja kode
Setiap page mendefinisikan tipe baris (`TeacherExamRow` atau `StudentExamRow`), daftar menu, kolom bertipe `TableColumn<T>[]`, dan komponen halaman. Tipe tersebut adalah rancangan untuk tampilan dan tidak menyatakan bentuk response API. Baris tetap kosong (`rows={[]}`) agar `Table` menampilkan pesan bahwa sumber data belum tersambung. `getRowKey` memakai `id` stabil jika kelak data asli dipetakan.

Kedua page merupakan Server Component dan memakai `DashboardLayout`, satu `Card`, serta `Table`. Topbar menggunakan judul “Ujian”. Tidak ada tombol atau tautan yang berpura-pura dapat mengelola ujian atau memulai pengerjaan. Menu Ujian diaktifkan hanya pada halaman Guru dan Siswa.

#### Komponen yang digunakan
- `DashboardLayout`: menyusun Sidebar, Topbar, dan isi halaman.
- `Sidebar`: menampilkan menu Ujian aktif pada semua halaman Guru/Siswa; tidak ada menu Ujian Admin.
- `Topbar`: menampilkan judul halaman “Ujian”.
- `Card`: membingkai area daftar ujian.
- `Table`: menampilkan kolom dan empty state dengan scroll horizontal di layar kecil.

Button dan Input tidak dipakai karena belum ada aksi nyata yang dapat dihubungkan.

#### File dan routing
- `src/app/guru/ujian/page.tsx` menjadi `/guru/ujian`.
- `src/app/siswa/ujian/page.tsx` menjadi `/siswa/ujian`.
- Menu Ujian pada dashboard, Kelas, Materi, dan Tugas Guru menuju `/guru/ujian`.
- Menu Ujian pada dashboard, Kelas, Materi, dan Tugas Siswa menuju `/siswa/ujian`.
- Tidak ada folder `src/app/admin/ujian/`; `/admin/ujian` menghasilkan 404.

#### Cara mengembangkan
Sesudah endpoint tersedia dan disepakati, petakan response backend ke tipe tampilan lalu isi prop `rows`. Implementasikan form serta aksi Guru sesuai endpoint dan validasi backend. Untuk Siswa, tambahkan detail, alur pengerjaan, pengiriman jawaban, dan hasil hanya setelah kontrak serta aturan izin hasil dipastikan. Tambahkan loading/error state saat melakukan request. Jangan membuat endpoint, data, atau jadwal contoh.

#### Command
`npm.cmd run build` mengompilasi dan memeriksa route serta TypeScript. `npm.cmd run lint` menjalankan ESLint. `npx.cmd tsc --noEmit` memeriksa tipe tanpa menghasilkan file. `npm.cmd run start -- --hostname 127.0.0.1 --port 3012` menjalankan build lokal untuk smoke test HTTP.

#### Hasil implementasi dan pengujian
Audit filesystem setelah laporan FASE 8 sebelumnya menemukan folder serta kedua file halaman Ujian belum ada. Keduanya kemudian dibuat. Build, lint, dan pemeriksaan TypeScript berhasil; `/guru/ujian` serta `/siswa/ujian` merespons HTTP 200 dan `/admin/ujian` HTTP 404. Penanda menu aktif dan tautan dari semua halaman Guru/Siswa juga diperiksa. Audit ini membetulkan status dokumentasi dan command log agar mengikuti kondisi file yang benar-benar ada.

### FASE 9 — Sistem Pengelolaan Kelas

#### Tujuan pembelajaran
Memahami bagaimana tiga role memakai halaman kelas yang berbeda, serta membedakan kerangka UI dari fitur yang benar-benar tersimpan di server.

#### Hak akses dan alur
- **Admin (`/admin/kelas`)** adalah satu-satunya role yang kelak membuat, mengedit, menghapus kelas, memilih Guru, serta mengganti/menonaktifkan kode. Form Tambah Kelas meminta nama dan deskripsi opsional. Kode tidak diisi Admin: backend harus membuat kode unik yang mudah dibaca dan sulit ditebak.
- **Guru (`/guru/kelas`)** hanya melihat kelas yang ditugaskan dan dapat menyalin kode dari kelas yang benar-benar diterima API. UI tidak menyediakan pengelolaan kelas atau kode.
- **Siswa (`/siswa/kelas`)** dapat membuka dialog Gabung Kelas dan memasukkan kode. Server kelak memvalidasi kode, memperlihatkan identitas kelas dan Guru, lalu menerima konfirmasi bergabung. UI sekarang tidak mengirim permintaan dan tidak menyatakan keberhasilan.

#### Struktur kode dan komponen
Ketiga route tetap berupa Server Component untuk menyusun `DashboardLayout`, judul halaman, dan navigasi. Interaksi lokal dipisahkan ke Client Components karena membutuhkan state dialog atau Clipboard API:
- `src/components/classes/AdminClassManager.tsx`: kartu/tabel kelas, dialog form, tipe baris presentasi, serta tombol simpan/edit/hapus/pengaturan kode yang dinonaktifkan sampai kontrak API tersedia.
- `src/components/classes/TeacherClassList.tsx`: tabel kelas dan fungsi `navigator.clipboard.writeText`. Pesan salin diumumkan melalui area `aria-live`; daftar saat ini kosong.
- `src/components/classes/StudentJoinClass.tsx`: tombol dan dialog input kode. Submit dihentikan dan tombol Gabung dinonaktifkan agar tidak membuat kelas atau keanggotaan palsu.
- `src/app/admin/kelas/page.tsx`, `src/app/guru/kelas/page.tsx`, dan `src/app/siswa/kelas/page.tsx`: route App Router yang meletakkan komponen role di layout bersama. Siswa menggunakan `Card.headerAction` untuk tombol Gabung.

Komponen reusable yang dipakai: `DashboardLayout`, `Card`, `Table`, `Button`, `Input`, dan `Modal`. Tipe `AdminClassRow`/`TeacherClassRow` hanya gambaran kebutuhan UI, bukan klaim kontrak response Laravel. Daftar kelas tidak diisi data contoh.

#### Keamanan dan kebutuhan API untuk developer backend
Audit baca-saja menemukan `backend/routes/api.php` belum tersedia; `backend/routes/web.php` hanya memiliki route halaman sambutan. Karena itu belum ada kontrak API kelas yang dapat diintegrasikan. Perlu disepakati operasi untuk daftar semua kelas Admin, daftar Guru, daftar kelas siswa, mengambil pilihan Guru, CRUD kelas, membuat kode otomatis, mengganti/menonaktifkan kode, memeriksa kode dan mengambil pratinjau kelas/Guru, serta mengonfirmasi keanggotaan.

Backend perlu memastikan kode unik dan tidak mudah ditebak; membatasi percobaan kode salah; memvalidasi semua kode di server; mencegah keanggotaan siswa ganda; membatasi pembuatan/pengelolaan kelas kepada Admin; membatasi daftar Guru ke kelas yang ditugaskan; membatasi daftar Siswa ke kelas yang diikuti; dan mengizinkan Admin menonaktifkan atau mengganti kode. Frontend tidak dapat menggantikan otorisasi server. Format ilustrasi ERD bukan kontrak API.

#### Command dan pengembangan berikutnya
`npm.cmd run build` membangun aplikasi Next.js. `npm.cmd run lint` memeriksa aturan ESLint. `npx.cmd tsc --noEmit` memeriksa tipe TypeScript tanpa berkas output. `npm.cmd run start -- --hostname 127.0.0.1 --port 3012` menjalankan build lokal untuk smoke test HTTP. Perintah dan hasil aktual fase ini dicatat berurutan pada `COMMAND-LOG.md`.

Setelah kontrak disepakati, developer frontend dapat memetakan response nyata ke tipe UI, menambahkan loading/error state, lalu mengaktifkan form dan aksi sesuai role. Jangan mengarang URL, format JSON, atau menyimpan perubahan hanya di state browser.

#### Hasil
Ketiga route menyiapkan UI sesuai peran dan empty state, tanpa API atau data palsu. Pengujian build, lint, TypeScript, status HTTP, navigasi, dan indikator aktif dicatat pada bagian FASE 9 di command log. Pengujian visual browser hanya boleh diklaim jika benar-benar dilakukan.

### Fitur berikutnya (belum dikerjakan)
Integrasi API kelas dan fitur pembelajaran selanjutnya menunggu kontrak API serta persetujuan tahap berikutnya.

### Command
Belum ada command tambahan untuk fitur lanjutan setelah halaman Ujian.

### Kode program
Belum ada kode untuk fitur lanjutan tersebut.

### File dan folder
Folder fitur lanjutan belum dibuat.

### Hasil yang diharapkan
Fitur berikutnya dikembangkan setelah kebutuhan dan kontrak API dikonfirmasi.

## BAB 11 — Testing dan Debugging

### Tujuan pembelajaran
Membedakan pemeriksaan build, pemeriksaan server, pengujian tampilan, dan integrasi.

### Penjelasan materi
**FASE 1–9 telah diperiksa.** Audit langsung sebelumnya menemukan file halaman Ujian belum ada; file itu kemudian dibuat. Pada FASE 9, build Next.js, lint, dan TypeScript berhasil. `/admin/kelas`, `/guru/kelas`, dan `/siswa/kelas` merespons HTTP 200; marker aktif dan tautan dari dashboard diperiksa. Tidak ada pengujian visual. Alur kelas masih menunggu API, dan backend/database tidak diubah.

### Command
`npm.cmd run build` membangun aplikasi dan memeriksa tipe. `npm.cmd run lint` memeriksa kode sesuai aturan ESLint project. `Invoke-WebRequest -Uri http://127.0.0.1:3000/admin -UseBasicParsing` (juga `/guru` dan `/siswa`) memeriksa status serta judul route. `rg -n "md:flex|md:hidden|overflow-x-auto" src\\components src\\app` memeriksa class responsif pada layout dan tabel. Tampilan pada viewport nyata belum dapat diperiksa karena tool browser tidak tersedia.

### Kode program
Build juga menjalankan pemeriksaan TypeScript sesuai output Next.js.

### File dan folder
Hasil build berada di `.next/` dan diabaikan Git melalui `.gitignore`.

### Hasil yang diharapkan
Aplikasi dapat dibangun dan halaman awal dapat dibuka secara lokal.

## BAB 12 — Penutup

### Tujuan pembelajaran
Meringkas hasil fase, kendala, solusi, dan pekerjaan berikutnya.

### Penjelasan materi
**Status: FASE 1–10 telah dikerjakan dan FASE 10 direvisi.** Dashboard role serta halaman Kelas, Materi, Tugas, dan Ujian Guru/Siswa tersedia dengan empty state. Halaman publik terbaru menyediakan Welcome dan Login saja; akun Siswa dibuat Admin. Autentikasi belum terhubung API; backend/database tidak diubah.

### Command
Semua command yang benar-benar dijalankan dicatat pada `COMMAND-LOG.md`.

### Kode program
Fondasi awal terdapat pada `src/app/` dan konfigurasi project di root `frontend/`.

### File dan folder
Lihat `STRUKTUR-PROJECT.md`.

### Hasil yang diharapkan
Dashboard serta halaman Kelas, Materi, Tugas, dan Ujian frontend tersedia sesuai role. Halaman publik Welcome dan Login tersedia; pembuatan akun Siswa oleh Admin dan autentikasi menunggu integrasi sistem/API.

## FASE 10 — Welcome, Login, dan Register

### Tujuan pembelajaran
Mengenal cara App Router Next.js memetakan file `page.tsx` ke URL dan cara berbagi komponen UI antarhalaman.

### Penjelasan halaman
`/` menjadi halaman Welcome MYLMS dengan pengantar singkat dan tautan ke `/login` serta `/register`. Halaman Login menyediakan input email dan password. Halaman Register menyediakan nama lengkap, email, password, konfirmasi password, serta role Guru atau Siswa; pilihan Admin tidak disediakan. Semua halaman memakai tampilan terang, aksen biru, dan tata letak responsif.

Login dan Register saat ini hanya UI. Tombol kirim dinonaktifkan dan keterangan menjelaskan autentikasi belum terhubung. Tidak ada request, pengalihan ke dashboard, ataupun penyimpanan akun. Pengiriman data menunggu endpoint API Laravel.

### Penjelasan komponen dan kode
- `src/components/auth/Brand.tsx` menampilkan tanda dan nama MYLMS serta tautan pulang ke Welcome; komponen ini dipakai ulang di tiga halaman.
- `src/components/auth/AuthNotice.tsx` menjelaskan status integrasi autentikasi.
- `src/app/page.tsx`, `src/app/login/page.tsx`, dan `src/app/register/page.tsx` mengekspor komponen halaman untuk route `/`, `/login`, dan `/register`. App Router mengenali route berdasarkan lokasi file.
- `Link` dari `next/link` digunakan untuk navigasi. Label input terhubung ke `id`; `autoComplete` memberi petunjuk jenis isian pada browser. Tombol memakai `disabled` agar alur tidak berpura-pura berhasil.

### Command dan hasil pemeriksaan
`npm.cmd run lint` berhasil tanpa error. Build biasa ke `.next` gagal karena file trace dan lock tidak dapat diakses (EPERM). Build berhasil saat output diarahkan sementara ke `.next-fase10`; konfigurasi dan `tsconfig.json` dikembalikan setelah build. Ketiga route merespons HTTP 200 dan tautan antarrute diperiksa. Role Guru/Siswa ada dan Admin tidak ada. Belum dilakukan pemeriksaan tampilan lewat browser.

### File dan folder
Halaman Login dan Register berada di `src/app/login/` dan `src/app/register/`. Komponen bersama berada di `src/components/auth/`. Welcome menggantikan preview di `src/app/page.tsx`; dashboard role tidak diubah.

### Hasil yang diharapkan
Riwayat bagian ini menjelaskan implementasi FASE 10 sebelum revisi pendaftaran; status terbaru dicatat setelah bagian tersebut.

## Revisi FASE 10 — Login tanpa pendaftaran mandiri

### Aturan akun dan autentikasi
Halaman publik MYLMS hanya menyediakan akses Login. Pendaftaran mandiri dihapus karena akun Siswa dibuat oleh Admin, lalu informasi login diberikan kepada Siswa. Tidak ada alur pembuatan akun Guru yang ditambahkan. Halaman Login meminta email dan password serta menjelaskan bahwa kredensial diberikan Admin.

API Laravel belum tersedia, sehingga tombol Login tetap nonaktif. Form tidak mengirim atau menyimpan data, tidak membuat sesi autentikasi, dan tidak mengarahkan pengguna ke dashboard. Route `/register` tidak lagi memiliki file halaman; Next.js menampilkan 404. Backend dan database tidak diubah.

### File yang diubah dan dihapus
- Diubah: `src/app/page.tsx` menampilkan satu tombol Masuk; `src/app/login/page.tsx` menampilkan kredensial Admin dan keterangan autentikasi; `src/components/auth/Brand.tsx` menegaskan identitas MYLMS; `docs/STRUKTUR-PROJECT.md` memperbarui inventaris.
- Dihapus: `src/app/register/page.tsx` (sudah tidak ada di workspace saat revisi diperiksa).
- Tidak ada komponen khusus Register tersisa dan tidak ada dependency yang ditambahkan.

### Pemeriksaan revisi
Hasil lint, build, route, dan pencarian tautan setelah revisi dicatat pada `COMMAND-LOG.md`. Pemeriksaan visual browser belum dilakukan.

### Hasil yang diharapkan
Pengunjung memakai halaman Welcome untuk menuju Login. Admin membuat akun Siswa; autentikasi tetap menunggu API Laravel.
