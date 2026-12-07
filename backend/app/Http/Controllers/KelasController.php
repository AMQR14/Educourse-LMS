<?php

namespace App\Http\Controllers;

use App\Models\Kelas;
use App\Models\KelasUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class KelasController extends Controller
{
    // Menampilkan daftar kelas berdasarkan role user yang login
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role === 'guru') {
            // Guru melihat kelas yang dia ampu
            $kelas = Kelas::where('guru_id', $user->id)->get();
        } elseif ($user->role === 'siswa') {
            // Siswa melihat kelas yang dia ikuti melalui tabel kelas_user
            $kelasIds = KelasUser::where('user_id', $user->id)->pluck('kelas_id');
            $kelas = Kelas::whereIn('id', $kelasIds)->get();
        } else {
            // Admin melihat semua kelas
            $kelas = Kelas::all();
        }

        return response()->json([
            'message' => 'Berhasil mengambil data kelas.',
            'data'    => $kelas,
        ]);
    }

    // Membuat kelas baru (guru/admin)
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'nama_kelas' => ['required', 'string', 'max:255'],
            'deskripsi'  => ['nullable', 'string', 'max:255'],
        ]);

        do {
            $kode = strtoupper(Str::random(6));
        } while (Kelas::withTrashed()->where('kode', $kode)->exists());

        $kelas = Kelas::create([
            'guru_id'   => $request->user()->id,
            'nama'      => $request->nama_kelas,
            'deskripsi' => $request->deskripsi,
            'kode'      => $kode,
        ]);

        return response()->json([
            'message' => 'Kelas berhasil dibuat.',
            'data'    => $kelas,
        ], 201);
    }

    // Siswa bergabung ke kelas menggunakan kode kelas
    public function join(Request $request): JsonResponse
    {
        $request->validate([
            'kode_kelas' => ['required', 'string'],
        ]);

        $kelas = Kelas::where('kode', strtoupper(trim($request->kode_kelas)))->first();

        if (! $kelas) {
            return response()->json(['message' => 'Kode kelas tidak ditemukan.'], 404);
        }

        $user = $request->user();

        $sudahGabung = KelasUser::where('kelas_id', $kelas->id)
            ->where('user_id', $user->id)
            ->exists();

        if ($sudahGabung) {
            return response()->json([
                'message' => 'Kamu sudah bergabung di kelas ini.',
            ], 422);
        }

        KelasUser::create([
            'kelas_id' => $kelas->id,
            'user_id'  => $user->id,
            'role'     => 'siswa',
        ]);

        return response()->json([
            'message' => 'Berhasil bergabung ke kelas.',
            'data'    => $kelas,
        ]);
    }
}