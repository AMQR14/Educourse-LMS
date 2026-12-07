<?php

namespace App\Http\Controllers;

use App\Models\Kelas;
use App\Models\KelasUser;
use App\Models\PengumpulanTugas;
use App\Models\Tugas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TugasController extends Controller
{
    // Daftar tugas dalam satu kelas (guru pemilik kelas atau siswa anggota kelas)
    public function index(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        $user  = $request->user();

        $boleh = ($user->role === 'guru' && (int) $kelas->guru_id === (int) $user->id)
            || ($user->role === 'siswa' && $this->anggotaKelas($kelas->id, $user->id));

        if (! $boleh) {
            return response()->json(['message' => 'Anda tidak punya akses ke kelas ini.'], 403);
        }

        $tugas = Tugas::where('kelas_id', $kelas->id)->latest()->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar tugas.',
            'data'    => $tugas,
        ]);
    }

    // Guru membuat tugas baru di kelas miliknya
    public function store(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        $user  = $request->user();

        if ((int) $kelas->guru_id !== (int) $user->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
        }

        $request->validate([
            'judul'      => ['required', 'string', 'max:255'],
            'deskripsi'  => ['nullable', 'string'],
            'deadline'   => ['required', 'date'],
            'nilai_maks' => ['nullable', 'integer', 'min:1', 'max:1000'],
        ]);

        $tugas = Tugas::create([
            'user_id'    => $user->id,
            'kelas_id'   => $kelas->id,
            'judul'      => $request->judul,
            'text'       => $request->deskripsi,
            'tenggat'    => $request->deadline,
            'nilai_maks' => $request->integer('nilai_maks', 100),
        ]);

        return response()->json([
            'message' => 'Tugas berhasil dibuat.',
            'data'    => $tugas,
        ], 201);
    }

    // Siswa mengumpulkan tugas (boleh kirim ulang selama belum dinilai)
    public function submit(Request $request, $tugasId): JsonResponse
    {
        $request->validate([
            'file_path' => ['nullable', 'string', 'max:255'],
            'jawaban'   => ['nullable', 'string'],
        ]);

        if (! $request->filled('file_path') && ! $request->filled('jawaban')) {
            return response()->json(['message' => 'Isi jawaban atau file_path.'], 422);
        }

        $tugas = Tugas::findOrFail($tugasId);
        $user  = $request->user();

        if (! $this->anggotaKelas($tugas->kelas_id, $user->id)) {
            return response()->json(['message' => 'Kamu tidak tergabung di kelas ini.'], 403);
        }

        $sudah = PengumpulanTugas::where('tugas_id', $tugas->id)
            ->where('user_id', $user->id)
            ->first();

        if ($sudah && $sudah->nilai !== null) {
            return response()->json(['message' => 'Tugas sudah dinilai, tidak bisa dikumpulkan ulang.'], 422);
        }

        $terlambat = $tugas->tenggat !== null && now()->greaterThan($tugas->tenggat);

        $pengumpulan = PengumpulanTugas::updateOrCreate(
            ['tugas_id' => $tugas->id, 'user_id' => $user->id],
            [
                'jawaban'      => $request->jawaban,
                'file'         => $request->file_path,
                'terlambat'    => $terlambat,
                'submitted_at' => now(),
            ]
        );

        return response()->json([
            'message' => $terlambat ? 'Tugas dikumpulkan (terlambat).' : 'Tugas berhasil dikumpulkan.',
            'data'    => $pengumpulan,
        ]);
    }

    private function anggotaKelas($kelasId, $userId): bool
    {
        return KelasUser::where('kelas_id', $kelasId)
            ->where('user_id', $userId)
            ->exists();
    }
}