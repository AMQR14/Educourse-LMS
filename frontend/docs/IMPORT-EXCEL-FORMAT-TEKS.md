# Import Soal Excel MYLMS — Tabel Baru dan Format Teks Lama

Fitur tersedia di halaman Guru `/guru/ujian/{id}/soal` pada ujian draft. Pilih **Import Soal Excel**, lalu unggah atau seret file `.xlsx` (maksimal 10 MB). Pembacaan berjalan di browser; unggahan tidak dikirim ke server. Guru memeriksa dan memperbaiki preview terlebih dahulu, lalu memilih **Import Semua Soal**.

## Format utama: template tabel

Template unduhan adalah `public/Template_Import_Soal_Ujian_MYLMS.xlsx`. Workbook lampiran memiliki sheet `Petunjuk` dan `Data Soal`; parser hanya membaca `Data Soal`. Kolom dipetakan memakai nama header, bukan posisi kolom. Header wajib: `Nomor`, `Jenis`, `Pertanyaan`, `Pilihan A`–`Pilihan D`, `Kunci Jawaban`, dan `Poin`. `Pilihan E` bersifat opsional; label seperti `Pilihan E (Opsional)` didukung.

Setiap baris data memuat satu soal. `Jenis` menerima `PG`/`PILIHAN GANDA` atau `ESSAY`. Baris kosong (sel kosong A–J) diabaikan. Baris yang memiliki sebagian data tetap dibuat sebagai preview dan divalidasi dengan nomor baris Excel.

## Kompatibilitas format teks lama

Jika tidak ada sheet `Data Soal`, parser mencoba sheet `Soal` format lama: semua teks di kolom A, satu soal dipisahkan baris kosong, pertanyaan dimulai nomor dan titik, pilihan memakai `A.`–`D.`/`E.`, serta metadata `Kunci:`, `Poin:`, dan `Jenis: ESSAY`. Sheet `Petunjuk` selalu diabaikan. Tombol unduh mengarah ke template tabel baru.

## Parser dan validasi

Pembaca XLSX ringan di `src/lib/question-text-xlsx.ts` membaca ZIP/XML workbook, relasi sheet, shared strings maupun inline strings, lalu memetakan header dan nilai sel. Teks pertanyaan/pilihan, termasuk HTML dan karakter khusus, dipertahankan sebagai teks. Baris kosong diabaikan; jumlah maksimum 100 soal dan ukuran file 10 MB. Workbook kosong/rusak, sheet atau header hilang, kompresi tidak didukung, dan ekstensi selain `.xlsx` menghasilkan pesan yang jelas.

PG wajib memiliki nomor positif, pertanyaan, opsi A–D, kunci yang cocok dengan opsi terisi, dan poin integer 1–1000. Essay wajib memiliki nomor positif, pertanyaan, poin integer 1–1000, serta tidak boleh memiliki opsi atau kunci. Kesalahan menampilkan nomor baris Excel; preview dapat memperbaiki nomor, jenis, pertanyaan, opsi, kunci, poin, atau menghapus soal. Impor diblokir selama ada kesalahan. Ringkasan menunjukkan jumlah valid/tidak valid dan jenis soal.

## API dan status implementasi

`backend/API_REFERENCE.md` dan `UjianController::storeQuestion` mendokumentasikan `POST /api/ujian/{ujianId}/soal` untuk satu soal per request. Request menerima `soal`, `jenis`, `bobot` integer 1–1000, `urutan`, dan untuk pilihan ganda `opsi` 2–5 dengan tepat satu `is_correct`. Response sukses `201` berisi `data` untuk soal dan opsinya. Tidak ada endpoint bulk import. Karena itu frontend mengirim soal secara serial, menghentikan antrean saat satu request gagal, mengeluarkan soal yang terkonfirmasi sukses dari daftar retry, menyebut nomor sukses/gagal/belum dikirim, dan memuat ulang detail ujian dari API untuk menampilkan soal yang tersimpan. Jika koneksi putus saat request, status request mungkin belum dapat dipastikan; periksa detail ujian sebelum mengirim ulang soal yang statusnya tidak jelas.

Contoh request pilihan ganda:

```json
{
  "soal": "Apa kepanjangan HTML?",
  "jenis": "pilihan_ganda",
  "bobot": 10,
  "urutan": 0,
  "opsi": [
    { "label": "A", "teks": "HyperText Markup Language", "is_correct": true },
    { "label": "B", "teks": "HighText Machine Language", "is_correct": false },
    { "label": "C", "teks": "HyperTool Multi Language", "is_correct": false },
    { "label": "D", "teks": "Home Tool Markup Language", "is_correct": false }
  ]
}
```

Contoh request essay:

```json
{ "soal": "Jelaskan pengertian HTML!", "jenis": "essay", "bobot": 20, "urutan": 1 }
```

Kedua request memakai respons yang didokumentasikan API: `201` dengan `{"message":"Soal berhasil dibuat.","data":<question>}`. Endpoint bulk yang disarankan untuk pekerjaan backend adalah `POST /api/ujian/{ujianId}/soal/bulk` dengan `{ "soal": [<payload create question>, ...] }`, validasi atomik seluruh soal, dan respons `201` berbentuk `{"message":"Soal berhasil dibuat.","data":[<question>, ...]}`. Endpoint usulan ini belum ada dan tidak dipanggil frontend.

## File implementasi

- `src/lib/question-text-xlsx.ts`: parser dan validasi awal XLSX.
- `tests/import-question-xlsx.test.mjs`: pengujian Node built-in untuk kedua template, workbook ZIP/XML, variasi parser, payload API, dan batas soal.
- `src/components/exams/ImportQuestionsExcel.tsx`: upload, preview/edit, validasi, dan penyimpanan serial.
- `src/components/exams/TeacherExamQuestions.tsx`: tombol dan integrasi panel pada pengelolaan soal Guru.
- `public/Template_Import_Soal_Ujian_MYLMS.xlsx`: template tabel utama untuk diunduh Guru.
- `public/Template_Import_Soal_MYLMS_Format_Teks.xlsx`: template lama yang tetap dapat diimpor.
- `docs/IMPORT-EXCEL-FORMAT-TEKS.md`: format, aturan, dan kontrak backend yang dibutuhkan.
- `docs/STRUKTUR-PROJECT.md`, `docs/MODUL-PEMBELAJARAN.md`, `docs/COMMAND-LOG.md`: inventaris, modul, dan catatan verifikasi.

Jalankan tes parser dengan `node.exe --experimental-strip-types --test tests/import-question-xlsx.test.mjs` pada Node yang mendukung strip-types. Tes workbook menggunakan shim DOM sederhana karena Node tidak menyediakan DOMParser; di aplikasi, parsing XML memakai DOMParser browser.
