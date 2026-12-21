<?php

namespace App\Http\Controllers;

use App\Models\Kelas;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        $profile = $user->only([
            'id',
            'nama',
            'email',
            'role',
            'nis',
            'nik',
            'profile_picture',
            'created_at',
        ]);

        if ($user->role === 'guru') {
            $profile['classes'] = $user->kelasDiampu()
                ->where('status', Kelas::STATUS_AKTIF)
                ->withCount(['anggota as siswa_count' => fn ($members) => $members->where('users.role', 'siswa')])
                ->get(['id', 'nama', 'kode']);
        } else {
            $profile['classes'] = $user->kelas()
                ->where('status', Kelas::STATUS_AKTIF)
                ->wherePivot('role', 'siswa')
                ->with('guru:id,nama')
                ->get(['kelas.id', 'kelas.nama', 'kelas.kode', 'kelas.guru_id']);
        }

        return response()->json(['data' => $profile]);
    }

    public function updatePicture(Request $request): JsonResponse
    {
        $request->validate([
            'profile_picture' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $user = $request->user();
        $file = $request->file('profile_picture');
        $newPath = $file->store("profile-pictures/{$user->id}", 'local');

        if ($user->profile_picture) {
            Storage::disk('local')->delete($user->profile_picture);
        }

        $user->profile_picture = $newPath;
        $user->save();

        return response()->json([
            'message' => 'Foto profil berhasil diperbarui.',
            'data' => $user->fresh(),
        ]);
    }

    public function deletePicture(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->profile_picture) {
            Storage::disk('local')->delete($user->profile_picture);
            $user->profile_picture = null;
            $user->save();
        }

        return response()->json([
            'message' => 'Foto profil berhasil dihapus.',
            'data' => $user->fresh(),
        ]);
    }

    public function picture(Request $request)
    {
        $user = $request->user();

        if (! $user->profile_picture || ! Storage::disk('local')->exists($user->profile_picture)) {
            abort(404);
        }

        return Storage::disk('local')->response($user->profile_picture);
    }

    public function userPicture(User $user)
    {
        if (! $user->profile_picture || ! Storage::disk('local')->exists($user->profile_picture)) {
            abort(404);
        }

        return Storage::disk('local')->response($user->profile_picture);
    }
}
