<?php

namespace App\Http\Controllers;

use App\Models\Kelas;
use App\Models\Tugas;
use App\Models\PengumpulanTugas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TugasController extends Controller
{
    // Menampilkan daftar tugas berdasarkan kelas
    public function index(Request $request, $kelasId): JsonResponse
    {
        $tugas = Tugas::where('kelas_id', $kelasId)->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar tugas.',
            'data'    => $tugas,
        ]);
    }

    // Guru membuat tugas baru di dalam kelas
    public function store(Request $request, $kelasId): JsonResponse
    {
        $request->validate([
            'judul'        => ['required', 'string', 'max:255'],
            'deskripsi'    => ['nullable', 'string'],
            'deadline'     => ['required', 'date'],
        ]);

        $tugas = Tugas::create([
            'kelas_id'   => $kelasId,
            'judul'      => $request->judul,
            'deskripsi'  => $request->deskripsi,
            'deadline'   => $request->deadline,
        ]);

        return response()->json([
            'message' => 'Tugas berhasil dibuat.',
            'data'    => $tugas,
        ], 201);
    }

    // Siswa mengumpulkan tugas
    public function submit(Request $request, $tugasId): JsonResponse
    {
        $request->validate([
            'file_path' => ['required', 'string'], // Bisa diganti dengan validasi file asli jika menggunakan upload file
        ]);

        $user = $request->user();

        // Simpan atau update pengumpulan tugas siswa
        $pengumpulan = PengumpulanTugas::updateOrCreate(
            [
                'tugas_id' => $tugasId,
                'user_id'  => $user->id,
            ],
            [
                'file_path' => $request->file_path,
                'status'    => 'dikumpulkan',
            ]
        );

        return response()->json([
            'message' => 'Tugas berhasil dikumpulkan.',
            'data'    => $pengumpulan,
        ]);
    }
}