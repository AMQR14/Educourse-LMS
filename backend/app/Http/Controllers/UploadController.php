<?php

namespace App\Http\Controllers;

use App\Models\Kelas;
use App\Models\KelasUser;
use App\Models\Upload;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class UploadController extends Controller
{
    public function index(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        if (! $this->bolehAkses($kelas, $request->user())) {
            return response()->json(['message' => 'Anda tidak punya akses ke kelas ini.'], 403);
        }

        return response()->json([
            'data' => Upload::where('kelas_id', $kelas->id)->with('pengunggah:id,nama')->latest()->get(),
        ]);
    }

    public function store(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        if ($kelas->guru_id !== $request->user()->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
        }

        $data = $request->validate([
            'judul' => ['required', 'string', 'max:255'],
            'text' => ['nullable', 'string'],
            'file' => ['required', 'file', 'max:20480'],
        ]);
        $file = $request->file('file');
        $path = $file->store("kelas/{$kelas->id}/uploads", 'local');
        $upload = Upload::create([
            'user_id' => $request->user()->id,
            'kelas_id' => $kelas->id,
            'judul' => $data['judul'],
            'text' => $data['text'] ?? null,
            'file' => $path,
            'mime_type' => $file->getMimeType(),
            'ukuran' => $file->getSize(),
        ]);

        return response()->json(['message' => 'Materi berhasil diunggah.', 'data' => $upload], 201);
    }

    public function download(Request $request, $uploadId)
    {
        $upload = Upload::findOrFail($uploadId);
        if (! $this->bolehAkses($upload->kelas, $request->user())) {
            return response()->json(['message' => 'Anda tidak punya akses ke materi ini.'], 403);
        }
        if (! Storage::disk('local')->exists($upload->file)) {
            abort(404);
        }

        return Storage::disk('local')->download($upload->file, basename($upload->file));
    }

    public function destroy(Request $request, $uploadId): JsonResponse
    {
        $upload = Upload::findOrFail($uploadId);
        if ((int) $upload->kelas->guru_id !== (int) $request->user()->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
        }

        Storage::disk('local')->delete($upload->file);
        $upload->delete();

        return response()->json(['message' => 'Materi berhasil dihapus.']);
    }

    private function bolehAkses(Kelas $kelas, $user): bool
    {
        return ($user->role === 'guru' && (int) $kelas->guru_id === (int) $user->id)
            || ($user->role === 'siswa' && KelasUser::where('kelas_id', $kelas->id)
                ->where('user_id', $user->id)->exists());
    }
}
