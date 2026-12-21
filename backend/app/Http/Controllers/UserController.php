<?php

namespace App\Http\Controllers;

use App\Models\HasilUjian;
use App\Models\Kelas;
use App\Models\LoginLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'role' => ['nullable', Rule::in(['admin', 'guru', 'siswa'])],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = User::query()->orderBy('nama');

        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }

        if ($request->filled('search')) {
            $cari = $request->search;
            $query->where(function ($q) use ($cari) {
                $q->where('nama', 'like', "%{$cari}%")
                    ->orWhere('email', 'like', "%{$cari}%")
                    ->orWhere('nis', 'like', "%{$cari}%");
            });
        }

        $users = $query->paginate($request->integer('per_page', 15));

        return response()->json([
            'message' => 'Berhasil mengambil data user.',
            'data' => $users->items(),
            'meta' => [
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', Rule::in(['admin', 'guru', 'siswa'])],
            'nis' => ['nullable', 'string', 'max:255', 'unique:users,nis'],
            'nik' => ['nullable', 'string', 'max:255', 'unique:users,nik'],
        ]);

        $user = User::create($data);

        return response()->json([
            'message' => 'User berhasil dibuat.',
            'data' => $user,
        ], 201);
    }

    public function show(User $user): JsonResponse
    {
        $userData = $user->only(['id', 'nama', 'email', 'role', 'nis', 'nik', 'profile_picture', 'created_at']);
        $userData['last_login_at'] = LoginLog::query()
            ->where('user_id', $user->id)
            ->latest('logged_in_at')
            ->value('logged_in_at');

        if ($user->role === 'siswa') {
            $userData['classes'] = $user->kelas()
                ->wherePivot('role', 'siswa')
                ->with('guru:id,nama,email')
                ->withCount('tugas')
                ->get(['kelas.id', 'kelas.nama', 'kelas.kode', 'kelas.guru_id']);
            $userData['submissions'] = $user->pengumpulan()
                ->with('tugas:id,kelas_id,judul', 'tugas.kelas:id,nama')
                ->latest('submitted_at')
                ->get(['id', 'user_id', 'tugas_id', 'nilai', 'submitted_at', 'terlambat']);
            $userData['exam_attempts'] = HasilUjian::query()
                ->where('user_id', $user->id)
                ->with('ujian:id,kelas_id,judul', 'ujian.kelas:id,nama')
                ->latest('mulai_at')
                ->get(['id', 'ujian_id', 'mulai_at', 'selesai_at', 'skor', 'skor_maks', 'status']);
        } elseif ($user->role === 'guru') {
            $userData['classes'] = $user->kelasDiampu()
                ->withCount(['anggota as siswa_count' => fn ($members) => $members->where('users.role', 'siswa'), 'tugas', 'ujians', 'uploads'])
                ->get(['id', 'nama', 'kode', 'deskripsi', 'created_at']);
        } else {
            $userData['classes'] = [];
            $userData['submissions'] = [];
            $userData['exam_attempts'] = [];
        }

        return response()->json(['data' => $userData]);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'nama' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:8'],
            'role' => ['sometimes', 'required', Rule::in(['admin', 'guru', 'siswa'])],
            'nis' => ['nullable', 'string', 'max:255', Rule::unique('users', 'nis')->ignore($user->id)],
            'nik' => ['nullable', 'string', 'max:255', Rule::unique('users', 'nik')->ignore($user->id)],
        ]);

        if (empty($data['password'])) {
            unset($data['password']);
        }

        if ($user->id === $request->user()->id && isset($data['role']) && $data['role'] !== $user->role) {
            return response()->json(['message' => 'Tidak bisa mengubah role akun sendiri.'], 422);
        }

        $user->update($data);

        return response()->json([
            'message' => 'User berhasil diperbarui.',
            'data' => $user->fresh(),
        ]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Tidak bisa menghapus akun sendiri.'], 422);
        }

        if (Kelas::where('guru_id', $user->id)->exists()) {
            return response()->json([
                'message' => 'User ini masih mengampu kelas. Pindahkan atau hapus kelasnya dulu.',
            ], 409);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json(['message' => 'User berhasil dihapus.']);
    }
}
