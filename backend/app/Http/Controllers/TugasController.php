<?php

namespace App\Http\Controllers;

use App\Models\Kelas;
use App\Models\KelasUser;
use App\Models\PengumpulanTugas;
use App\Models\Tugas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class TugasController extends Controller
{
    public function index(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        $user = $request->user();

        if (! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }

        $boleh = ($user->role === 'guru' && (int) $kelas->guru_id === (int) $user->id)
            || ($user->role === 'siswa' && $this->anggotaKelas($kelas->id, $user->id));

        if (! $boleh) {
            return response()->json(['message' => 'Anda tidak punya akses ke kelas ini.'], 403);
        }

        $query = Tugas::where('kelas_id', $kelas->id)->latest();
        if ($user->role === 'guru') {
            $query->withCount([
                'pengumpulan',
                'pengumpulan as pending_submission_count' => fn ($submissions) => $submissions->whereNull('nilai'),
            ]);
        } else {
            $query->with(['pengumpulan' => fn ($submissions) => $submissions
                ->where('user_id', $user->id)
                ->select('id', 'tugas_id', 'user_id', 'nilai', 'terlambat', 'submitted_at')]);
        }

        $tugas = $query->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar tugas.',
            'data' => $tugas,
        ]);
    }

    public function store(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        $user = $request->user();

        if ((int) $kelas->guru_id !== (int) $user->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
        }
        if (! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }

        $request->validate([
            'judul' => ['required', 'string', 'max:255'],
            'deskripsi' => ['nullable', 'string'],
            'deadline' => ['required', 'date'],
            'nilai_maks' => ['nullable', 'integer', 'min:1', 'max:1000'],
            'file' => ['nullable', 'file', 'mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,txt,zip,jpg,jpeg,png', 'max:10240'],
        ]);

        $filePath = null;
        if ($request->hasFile('file')) {
            $filePath = $request->file('file')->store('tugas', 'local');
        }

        $tugas = Tugas::create([
            'user_id' => $user->id,
            'kelas_id' => $kelas->id,
            'judul' => $request->judul,
            'text' => $request->deskripsi,
            'tenggat' => $request->deadline,
            'nilai_maks' => $request->integer('nilai_maks', 100),
            'file' => $filePath,
        ]);

        return response()->json([
            'message' => 'Tugas berhasil dibuat.',
            'data' => $tugas,
        ], 201);
    }

    public function show(Request $request, $tugasId): JsonResponse
    {
        $tugas = Tugas::findOrFail($tugasId);
        $user = $request->user();

        if (! $this->bolehAksesKelas($tugas->kelas_id, $user)) {
            return response()->json(['message' => 'Anda tidak punya akses ke tugas ini.'], 403);
        }

        $tugas->load(['kelas:guru_id,nama,id']);

        if ($user->role === 'guru') {
            $tugas->load(['pengumpulan.siswa:id,nama,email,nis']);
        } else {
            $tugas->setRelation(
                'pengumpulan',
                $tugas->pengumpulan()->where('user_id', $user->id)->get()
            );
        }

        return response()->json([
            'message' => 'Berhasil mengambil detail tugas.',
            'data' => $tugas,
        ]);
    }

    public function update(Request $request, $kelasId, $tugasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        $tugas = Tugas::where('kelas_id', $kelas->id)->findOrFail($tugasId);
        $user = $request->user();

        if ((int) $kelas->guru_id !== (int) $user->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
        }
        if (! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }

        $data = $request->validate([
            'judul' => ['sometimes', 'required', 'string', 'max:255'],
            'deskripsi' => ['sometimes', 'nullable', 'string'],
            'deadline' => ['sometimes', 'required', 'date'],
            'nilai_maks' => ['sometimes', 'required', 'integer', 'min:1', 'max:1000'],
            'file' => ['nullable', 'file', 'mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,txt,zip,jpg,jpeg,png', 'max:10240'],
        ]);

        $updates = [];
        if (array_key_exists('judul', $data)) {
            $updates['judul'] = $data['judul'];
        }
        if (array_key_exists('deskripsi', $data)) {
            $updates['text'] = $data['deskripsi'];
        }
        if (array_key_exists('deadline', $data)) {
            $updates['tenggat'] = $data['deadline'];
        }
        if (array_key_exists('nilai_maks', $data)) {
            $updates['nilai_maks'] = $data['nilai_maks'];
        }

        if ($request->hasFile('file')) {
            if ($tugas->file) {
                Storage::disk('local')->delete($tugas->file);
            }
            $updates['file'] = $request->file('file')->store('tugas', 'local');
        }

        $tugas->update($updates);

        return response()->json([
            'message' => 'Tugas berhasil diperbarui.',
            'data' => $tugas->fresh(),
        ]);
    }

    public function destroy(Request $request, $kelasId, $tugasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        $tugas = Tugas::where('kelas_id', $kelas->id)->findOrFail($tugasId);
        $user = $request->user();

        if ((int) $kelas->guru_id !== (int) $user->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
        }
        if (! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }

        if ($tugas->file) {
            Storage::disk('local')->delete($tugas->file);
        }

        foreach ($tugas->pengumpulan as $pengumpulan) {
            if ($pengumpulan->file) {
                Storage::disk('local')->delete($pengumpulan->file);
            }
        }

        $tugas->delete();

        return response()->json(['message' => 'Tugas berhasil dihapus.']);
    }

    public function submit(Request $request, $tugasId): JsonResponse
    {
        $request->validate([
            'file' => ['nullable', 'file', 'mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,txt,zip,jpg,jpeg,png', 'max:10240'],
            'jawaban' => ['nullable', 'string'],
        ]);

        if (! $request->hasFile('file') && ! $request->filled('jawaban')) {
            return response()->json(['message' => 'Isi jawaban atau unggah file.'], 422);
        }

        $tugas = Tugas::findOrFail($tugasId);
        $user = $request->user();

        if (! $tugas->kelas || ! $tugas->kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }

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

        $pengumpulan = $sudah ?? new PengumpulanTugas([
            'tugas_id' => $tugas->id,
            'user_id' => $user->id,
        ]);

        if ($request->filled('jawaban')) {
            $pengumpulan->jawaban = $request->jawaban;
        }

        if ($request->hasFile('file')) {
            if ($pengumpulan->file) {
                Storage::disk('local')->delete($pengumpulan->file);
            }
            $pengumpulan->file = $request->file('file')->store("pengumpulan/{$tugas->id}/{$user->id}", 'local');
        }

        $pengumpulan->terlambat = $terlambat;
        $pengumpulan->submitted_at = now();
        $pengumpulan->save();

        return response()->json([
            'message' => $terlambat ? 'Tugas dikumpulkan (terlambat).' : 'Tugas berhasil dikumpulkan.',
            'data' => $pengumpulan,
        ]);
    }

    public function submissions(Request $request, $tugasId): JsonResponse
    {
        $tugas = Tugas::findOrFail($tugasId);
        $user = $request->user();
        $kelas = $tugas->kelas;

        if ((int) $kelas->guru_id !== (int) $user->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu tugas ini.'], 403);
        }
        if (! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }

        $submissions = $tugas->pengumpulan()
            ->with('siswa:id,nama,email,nis')
            ->latest('submitted_at')
            ->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar pengumpulan tugas.',
            'data' => $submissions,
        ]);
    }

    public function mySubmission(Request $request, $tugasId): JsonResponse
    {
        $tugas = Tugas::findOrFail($tugasId);
        $user = $request->user();

        if (! $tugas->kelas || ! $tugas->kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }

        if (! $this->anggotaKelas($tugas->kelas_id, $user->id)) {
            return response()->json(['message' => 'Kamu tidak tergabung di kelas ini.'], 403);
        }

        $pengumpulan = $tugas->pengumpulan()->where('user_id', $user->id)->first();

        return response()->json([
            'message' => 'Berhasil mengambil pengumpulan tugas.',
            'data' => $pengumpulan,
        ]);
    }

    public function grade(Request $request, $tugasId, $pengumpulanId): JsonResponse
    {
        $tugas = Tugas::findOrFail($tugasId);
        $pengumpulan = PengumpulanTugas::where('tugas_id', $tugas->id)->findOrFail($pengumpulanId);
        $user = $request->user();

        if ((int) $tugas->kelas->guru_id !== (int) $user->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu tugas ini.'], 403);
        }
        if (! $tugas->kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }

        $data = $request->validate([
            'nilai' => ['required', 'numeric', 'min:0', 'max:'.$tugas->nilai_maks],
            'catatan' => ['nullable', 'string'],
        ]);

        $pengumpulan->update([
            'nilai' => $data['nilai'],
            'catatan' => $data['catatan'] ?? null,
            'dinilai_at' => now(),
        ]);

        return response()->json([
            'message' => 'Pengumpulan tugas berhasil dinilai.',
            'data' => $pengumpulan->fresh()->load('siswa:id,nama,email,nis'),
        ]);
    }

    public function downloadTugas(Request $request, $tugasId)
    {
        $tugas = Tugas::findOrFail($tugasId);
        $user = $request->user();

        if (! $this->bolehAksesKelas($tugas->kelas_id, $user) || ! $tugas->file) {
            abort(404);
        }

        if (! Storage::disk('local')->exists($tugas->file)) {
            abort(404);
        }

        return Storage::disk('local')->download($tugas->file);
    }

    public function downloadSubmission(Request $request, $pengumpulanId)
    {
        $pengumpulan = PengumpulanTugas::findOrFail($pengumpulanId);
        $user = $request->user();
        $tugas = $pengumpulan->tugas;

        $teacher = $user->role === 'guru' && (int) $tugas->kelas->guru_id === (int) $user->id;
        $owner = $user->role === 'siswa' && (int) $pengumpulan->user_id === (int) $user->id;

        if (! $teacher && ! $owner) {
            return response()->json(['message' => 'Anda tidak punya akses ke berkas ini.'], 403);
        }

        if (! $pengumpulan->file || ! Storage::disk('local')->exists($pengumpulan->file)) {
            abort(404);
        }

        return Storage::disk('local')->download($pengumpulan->file);
    }

    private function anggotaKelas($kelasId, $userId): bool
    {
        return KelasUser::where('kelas_id', $kelasId)
            ->where('user_id', $userId)
            ->exists();
    }

    private function bolehAksesKelas($kelasId, $user): bool
    {
        $kelas = Kelas::find($kelasId);

        return $kelas && $kelas->isActive() && (
            ($user->role === 'guru' && (int) $kelas->guru_id === (int) $user->id)
            || ($user->role === 'siswa' && $this->anggotaKelas($kelasId, $user->id))
        );
    }
}
