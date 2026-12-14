# MYLMS Frontend

Frontend MYLMS dikembangkan dengan Next.js App Router, React, TypeScript, Tailwind CSS, dan Lucide React. Backend Laravel berada di folder terpisah dan tidak diubah oleh frontend.

## Menjalankan Next.js

Pastikan Node.js versi 20.9 atau lebih baru tersedia, lalu dari folder `frontend` jalankan:

```bash
npm run dev
```

Buka `http://localhost:3000`. Untuk membuat build produksi jalankan `npm run build`, lalu `npm start` untuk menjalankan build tersebut.

## Masa transisi Vite

File starter Vite tetap disimpan agar tidak ada pekerjaan lama yang hilang. Script `npm run vite:dev`, `npm run vite:build`, dan `npm run vite:preview` tersedia untuk memeriksanya. Script utama `dev` dan `build` sekarang diarahkan ke Next.js.

## Dokumentasi belajar

- `docs/MODUL-PEMBELAJARAN.md` menjelaskan materi dan status tahapan pengembangan.
- `docs/STRUKTUR-PROJECT.md` mencatat file dan folder frontend.
- `docs/COMMAND-LOG.md` mencatat command yang benar-benar dijalankan dan hasilnya.
