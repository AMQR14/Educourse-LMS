<?php

namespace App\Http\Controllers;

use App\Models\Kelas;
use App\Models\KelasUser;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class KelasController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role === 'guru') {
            $kelas = Kelas::where('guru_id', $user->id)
                ->where('status', Kelas::STATUS_AKTIF)
                ->withCount([
                    'anggota as siswa_count' => fn ($members) => $members->where('users.role', 'siswa'),
                    'uploads as materials_count',
                    'tugas as tasks_count',
                    'ujians as exams_count',
                    'submissions as pending_submission_count' => fn ($submissions) => $submissions->whereNull('nilai'),
                ])
                ->get();
        } elseif ($user->role === 'siswa') {
            $kelas = Kelas::with('guru:id,nama,profile_picture')
                ->where('status', Kelas::STATUS_AKTIF)
                ->whereHas('anggota', fn ($members) => $members
                    ->where('users.id', $user->id)
                    ->where('kelas_user.role', 'siswa'))
                ->get();
        } else {
            $kelas = Kelas::with('guru:id,nama,profile_picture')
                ->withCount(['anggota as siswa_count' => fn ($members) => $members->where('users.role', 'siswa')])
                ->get();
        }

        return response()->json([
            'message' => 'Berhasil mengambil data kelas.',
            'data' => $kelas,
        ]);
    }

    public function show(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::with('guru:id,nama,profile_picture')->findOrFail($kelasId);
        $user = $request->user();
        if ($user->role !== 'admin' && ! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }

        $boleh = $user->role === 'admin'
            || ($user->role === 'guru' && (int) $kelas->guru_id === (int) $user->id)
            || ($user->role === 'siswa' && KelasUser::where('kelas_id', $kelas->id)
                ->where('user_id', $user->id)->exists());

        if (! $boleh) {
            return response()->json(['message' => 'Anda tidak punya akses ke kelas ini.'], 403);
        }

        return response()->json(['data' => $kelas]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'guru_id' => [
                'required',
                'integer',
                Rule::exists('users', 'id')->where(fn ($query) => $query->where('role', 'guru')),
            ],
            'nama' => ['required', 'string', 'max:255'],
            'deskripsi' => ['nullable', 'string', 'max:255'],
            'status' => ['sometimes', 'string', Rule::in([Kelas::STATUS_AKTIF, Kelas::STATUS_DRAFT])],
        ]);

        do {
            $kode = strtoupper(Str::random(6));
        } while (Kelas::withTrashed()->where('kode', $kode)->exists());

        $kelas = Kelas::create([
            'guru_id' => $data['guru_id'],
            'nama' => $data['nama'],
            'deskripsi' => $data['deskripsi'] ?? null,
            'kode' => $kode,
            'status' => $data['status'] ?? Kelas::STATUS_AKTIF,
        ]);

        return response()->json([
            'message' => 'Kelas berhasil dibuat.',
            'data' => $kelas,
        ], 201);
    }

    public function update(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        $user = $request->user();

        if ($request->exists('guru_id')) {
            return response()->json(['message' => 'Gunakan endpoint penetapan guru untuk mengubah guru kelas.'], 422);
        }

        if ($user->role === 'guru') {
            if ((int) $kelas->guru_id !== (int) $user->id) {
                return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
            }
            if (! $kelas->isActive()) {
                return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
            }
            if ($request->exists('deskripsi') || $request->exists('status')) {
                return response()->json(['message' => 'Hanya Admin yang dapat mengubah pengaturan kelas.'], 403);
            }
        }

        $data = $request->validate([
            'nama' => ['sometimes', 'required', 'string', 'max:255'],
            'deskripsi' => ['sometimes', 'nullable', 'string', 'max:255'],
            'status' => ['sometimes', 'string', Rule::in([Kelas::STATUS_AKTIF, Kelas::STATUS_DRAFT])],
        ]);

        $kelas->update($data);

        return response()->json(['message' => 'Kelas berhasil diperbarui.', 'data' => $kelas->fresh('guru:id,nama')]);
    }

    public function assignTeacher(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        $data = $request->validate([
            'guru_id' => [
                'required',
                'integer',
                Rule::exists('users', 'id')->where(fn ($query) => $query->where('role', 'guru')),
            ],
        ]);

        $kelas->update(['guru_id' => $data['guru_id']]);

        return response()->json([
            'message' => 'Guru berhasil ditetapkan ke kelas.',
            'data' => $kelas->fresh('guru:id,nama'),
        ]);
    }

    public function destroy(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);

        $kelas->guru_id = null;
        $kelas->save();
        $kelas->delete();

        return response()->json(['message' => 'Kelas berhasil diarsipkan.']);
    }

    public function members(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        if (! $this->isAdmin($request) && ! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }
        if (! $this->isAdmin($request) && (int) $kelas->guru_id !== (int) $request->user()->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
        }

        return response()->json([
            'data' => $kelas->anggota()->where('kelas_user.role', 'siswa')
                ->orderBy('users.nama')
                ->get(['users.id', 'users.nama', 'users.email', 'users.nis', 'users.profile_picture']),
        ]);
    }

    public function availableMembers(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        if (! $this->isAdmin($request) && ! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }
        if (! $this->isAdmin($request) && (int) $kelas->guru_id !== (int) $request->user()->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
        }

        $memberIds = KelasUser::query()
            ->where('kelas_id', $kelas->id)
            ->where('role', 'siswa')
            ->select('user_id');

        return response()->json([
            'data' => User::query()
                ->where('role', 'siswa')
                ->whereNotIn('id', $memberIds)
                ->orderBy('nama')
                ->get(['id', 'nama', 'email', 'nis']),
        ]);
    }

    public function removeMember(Request $request, $kelasId, $userId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        if (! $this->isAdmin($request) && ! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }
        if (! $this->isAdmin($request) && (int) $kelas->guru_id !== (int) $request->user()->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
        }

        $removed = KelasUser::where('kelas_id', $kelas->id)
            ->where('user_id', $userId)
            ->where('role', 'siswa')
            ->delete();
        if (! $removed) {
            return response()->json(['message' => 'Siswa tidak ditemukan di kelas ini.'], 404);
        }

        return response()->json(['message' => 'Siswa berhasil dikeluarkan dari kelas.']);
    }

    public function addMember(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        if (! $this->isAdmin($request) && ! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }
        if (! $this->isAdmin($request) && (int) $kelas->guru_id !== (int) $request->user()->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
        }

        $data = $request->validate([
            'user_id' => ['required', 'integer', Rule::exists('users', 'id')->where(fn ($query) => $query->where('role', 'siswa'))],
        ]);

        if (KelasUser::where('kelas_id', $kelas->id)->where('user_id', $data['user_id'])->exists()) {
            return response()->json(['message' => 'Siswa sudah terdaftar di kelas ini.'], 422);
        }

        KelasUser::create([
            'kelas_id' => $kelas->id,
            'user_id' => $data['user_id'],
            'role' => 'siswa',
        ]);

        return response()->json(['message' => 'Siswa berhasil ditambahkan ke kelas.'], 201);
    }

    public function leave(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        $removed = KelasUser::where('kelas_id', $kelas->id)
            ->where('user_id', $request->user()->id)
            ->where('role', 'siswa')
            ->delete();
        if (! $removed) {
            return response()->json(['message' => 'Kamu tidak tergabung di kelas ini.'], 404);
        }

        return response()->json(['message' => 'Berhasil keluar dari kelas.']);
    }

    public function join(Request $request): JsonResponse
    {
        $request->validate([
            'kode_kelas' => ['required', 'string'],
        ]);

        $kelas = Kelas::where('kode', strtoupper(trim($request->kode_kelas)))->first();

        if (! $kelas) {
            return response()->json(['message' => 'Kode kelas tidak ditemukan.'], 404);
        }

        if (! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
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
            'user_id' => $user->id,
            'role' => 'siswa',
        ]);

        return response()->json([
            'message' => 'Berhasil bergabung ke kelas.',
            'data' => $kelas,
        ]);
    }

    private function isAdmin(Request $request): bool
    {
        return $request->user()->role === 'admin';
    }
}
