<?php

namespace App\Http\Controllers;

use App\Models\HasilUjian;
use App\Models\JawabanSiswa;
use App\Models\Kelas;
use App\Models\KelasUser;
use App\Models\Soal;
use App\Models\Ujian;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class UjianController extends Controller
{
    public function index(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        if (! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }
        $user = $request->user();
        $isGuru = $user->role === 'guru' && (int) $kelas->guru_id === (int) $user->id;
        $isSiswa = $user->role === 'siswa' && $this->anggotaKelas($kelas->id, $user->id);

        if (! $isGuru && ! $isSiswa) {
            return response()->json(['message' => 'Anda tidak punya akses ke kelas ini.'], 403);
        }

        $query = Ujian::where('kelas_id', $kelas->id)->latest();
        if ($isSiswa) {
            $query->where('is_published', true);
            $query->with(['hasil' => fn ($results) => $results
                ->where('user_id', $user->id)
                ->select('id', 'ujian_id', 'user_id', 'status', 'mulai_at', 'selesai_at', 'skor', 'skor_maks')]);
        }

        $ujian = $query->get();
        if ($isSiswa) {
            $ujian->each(function (Ujian $exam): void {
                $result = $exam->hasil->first();
                $resultHidden = $result
                    && $result->status !== 'berlangsung'
                    && ! $exam->tampilkan_hasil;

                $exam->setAttribute('hasil_saya', $resultHidden ? null : $result);
                $exam->setAttribute('hasil_disembunyikan', (bool) $resultHidden);
                $exam->unsetRelation('hasil');
            });
        }

        return response()->json([
            'message' => 'Berhasil mengambil daftar ujian.',
            'data' => $ujian,
        ]);
    }

    public function store(Request $request, $kelasId): JsonResponse
    {
        $kelas = Kelas::findOrFail($kelasId);
        if ((int) $kelas->guru_id !== (int) $request->user()->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu kelas ini.'], 403);
        }
        if (! $kelas->isActive()) {
            return response()->json(['message' => 'Kelas ini masih berstatus draft dan belum dapat diakses.'], 403);
        }

        $data = $request->validate([
            'judul' => ['required', 'string', 'max:255'],
            'text' => ['nullable', 'string'],
            'waktu_mulai' => ['nullable', 'date'],
            'waktu_selesai' => ['nullable', 'date', 'after:waktu_mulai'],
            'durasi_menit' => ['nullable', 'integer', 'min:1', 'max:600'],
            'acak_soal' => ['sometimes', 'boolean'],
            'tampilkan_hasil' => ['sometimes', 'boolean'],
            'is_published' => ['sometimes', 'boolean'],
        ]);

        $ujian = Ujian::create($data + [
            'user_id' => $request->user()->id,
            'kelas_id' => $kelas->id,
        ]);

        return response()->json([
            'message' => 'Ujian berhasil dibuat.',
            'data' => $ujian,
        ], 201);
    }

    public function show(Request $request, $ujianId): JsonResponse
    {
        $ujian = Ujian::with(['soal.opsi'])->findOrFail($ujianId);
        $user = $request->user();
        if (! $this->bolehAkses($ujian, $user)) {
            return response()->json(['message' => 'Anda tidak punya akses ke ujian ini.'], 403);
        }

        $isGuru = $user->role === 'guru';
        if (! $isGuru && ! $ujian->is_published) {
            abort(404);
        }

        if (! $isGuru) {
            $ujian->soal->each(function (Soal $soal): void {
                $soal->makeHidden('kunci_essay');
                $soal->opsi->each->makeHidden('is_correct');
            });
        }
        if ($ujian->acak_soal) {
            $ujian->setRelation('soal', $ujian->soal->shuffle()->values());
        }

        return response()->json(['data' => $ujian]);
    }

    public function update(Request $request, $ujianId): JsonResponse
    {
        $ujian = Ujian::findOrFail($ujianId);
        if ((int) $ujian->kelas->guru_id !== (int) $request->user()->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu ujian ini.'], 403);
        }
        if ($ujian->hasil()->exists()) {
            return response()->json(['message' => 'Ujian tidak dapat diubah setelah ada siswa yang memulai.'], 409);
        }

        $data = $request->validate([
            'judul' => ['sometimes', 'required', 'string', 'max:255'],
            'text' => ['sometimes', 'nullable', 'string'],
            'waktu_mulai' => ['sometimes', 'nullable', 'date'],
            'waktu_selesai' => ['sometimes', 'nullable', 'date', 'after:waktu_mulai'],
            'durasi_menit' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:600'],
            'acak_soal' => ['sometimes', 'boolean'],
            'tampilkan_hasil' => ['sometimes', 'boolean'],
            'is_published' => ['sometimes', 'boolean'],
        ]);

        $ujian->update($data);

        return response()->json(['message' => 'Ujian berhasil diperbarui.', 'data' => $ujian->fresh()]);
    }

    public function destroy(Request $request, $ujianId): JsonResponse
    {
        $ujian = Ujian::findOrFail($ujianId);
        if ((int) $ujian->kelas->guru_id !== (int) $request->user()->id) {
            return response()->json(['message' => 'Anda bukan guru pengampu ujian ini.'], 403);
        }
        if ($ujian->hasil()->exists()) {
            return response()->json(['message' => 'Ujian yang sudah dimulai siswa tidak dapat dihapus.'], 409);
        }

        $ujian->delete();

        return response()->json(['message' => 'Ujian berhasil dihapus.']);
    }

    public function storeQuestion(Request $request, $ujianId): JsonResponse
    {
        $ujian = Ujian::findOrFail($ujianId);
        if (! $this->guruPemilik($ujian, $request)) {
            return response()->json(['message' => 'Anda bukan guru pengampu ujian ini.'], 403);
        }
        if ($ujian->hasil()->exists()) {
            return response()->json(['message' => 'Soal tidak dapat diubah setelah ujian dimulai.'], 409);
        }

        $data = $request->validate([
            'soal' => ['required', 'string'],
            'jenis' => ['required', Rule::in(['pilihan_ganda', 'essay'])],
            'bobot' => ['sometimes', 'integer', 'min:1', 'max:1000'],
            'kunci_essay' => ['nullable', 'string'],
            'urutan' => ['sometimes', 'integer', 'min:0', 'max:65535'],
            'opsi' => ['required_if:jenis,pilihan_ganda', 'array', 'min:2', 'max:5'],
            'opsi.*.label' => ['required_if:jenis,pilihan_ganda', 'string', 'max:5'],
            'opsi.*.teks' => ['required_if:jenis,pilihan_ganda', 'string'],
            'opsi.*.is_correct' => ['required_if:jenis,pilihan_ganda', 'boolean'],
        ]);

        if ($data['jenis'] === 'pilihan_ganda'
            && collect($data['opsi'])->where('is_correct', true)->count() !== 1) {
            return response()->json(['message' => 'Soal pilihan ganda harus memiliki tepat satu jawaban benar.'], 422);
        }
        $soal = DB::transaction(function () use ($data, $ujian): Soal {
            $soal = $ujian->soal()->create([
                'soal' => $data['soal'],
                'jenis' => $data['jenis'],
                'bobot' => $data['bobot'] ?? 1,
                'kunci_essay' => $data['kunci_essay'] ?? null,
                'urutan' => $data['urutan'] ?? 0,
            ]);

            foreach ($data['opsi'] ?? [] as $opsi) {
                $soal->opsi()->create($opsi);
            }

            return $soal->load('opsi');
        });

        return response()->json(['message' => 'Soal berhasil dibuat.', 'data' => $soal], 201);
    }

    public function updateQuestion(Request $request, $ujianId, $soalId): JsonResponse
    {
        $ujian = Ujian::findOrFail($ujianId);
        $soal = $ujian->soal()->with('opsi')->findOrFail($soalId);
        if (! $this->guruPemilik($ujian, $request)) {
            return response()->json(['message' => 'Anda bukan guru pengampu ujian ini.'], 403);
        }
        if ($ujian->hasil()->exists()) {
            return response()->json(['message' => 'Soal tidak dapat diubah setelah ujian dimulai.'], 409);
        }

        $data = $request->validate([
            'soal' => ['sometimes', 'required', 'string'],
            'bobot' => ['sometimes', 'required', 'integer', 'min:1', 'max:1000'],
            'kunci_essay' => ['sometimes', 'nullable', 'string'],
            'urutan' => ['sometimes', 'integer', 'min:0', 'max:65535'],
            'opsi' => ['sometimes', 'array', 'min:2', 'max:5'],
            'opsi.*.label' => ['required_with:opsi', 'string', 'max:5'],
            'opsi.*.teks' => ['required_with:opsi', 'string'],
            'opsi.*.is_correct' => ['required_with:opsi', 'boolean'],
        ]);

        if (isset($data['opsi']) && collect($data['opsi'])->where('is_correct', true)->count() !== 1) {
            return response()->json(['message' => 'Soal pilihan ganda harus memiliki tepat satu jawaban benar.'], 422);
        }

        DB::transaction(function () use ($data, $soal): void {
            $soal->update(collect($data)->except('opsi')->all());
            if (isset($data['opsi'])) {
                $soal->opsi()->delete();
                foreach ($data['opsi'] as $opsi) {
                    $soal->opsi()->create($opsi);
                }
            }
        });

        return response()->json(['message' => 'Soal berhasil diperbarui.', 'data' => $soal->fresh('opsi')]);
    }

    public function destroyQuestion(Request $request, $ujianId, $soalId): JsonResponse
    {
        $ujian = Ujian::findOrFail($ujianId);
        if (! $this->guruPemilik($ujian, $request)) {
            return response()->json(['message' => 'Anda bukan guru pengampu ujian ini.'], 403);
        }
        if ($ujian->hasil()->exists()) {
            return response()->json(['message' => 'Soal tidak dapat diubah setelah ujian dimulai.'], 409);
        }

        $ujian->soal()->findOrFail($soalId)->delete();

        return response()->json(['message' => 'Soal berhasil dihapus.']);
    }

    public function start(Request $request, $ujianId): JsonResponse
    {
        $ujian = Ujian::with('soal')->findOrFail($ujianId);
        $user = $request->user();
        if (! $this->anggotaKelas($ujian->kelas_id, $user->id)) {
            return response()->json(['message' => 'Kamu tidak tergabung di kelas ini.'], 403);
        }
        if (! $ujian->is_published || $ujian->soal->isEmpty()) {
            return response()->json(['message' => 'Ujian belum tersedia.'], 409);
        }
        if ($ujian->waktu_mulai && now()->lt($ujian->waktu_mulai)) {
            return response()->json(['message' => 'Ujian belum dimulai.'], 409);
        }
        if ($ujian->waktu_selesai && now()->gt($ujian->waktu_selesai)) {
            return response()->json(['message' => 'Waktu ujian telah berakhir.'], 409);
        }

        $sudahAda = HasilUjian::where('ujian_id', $ujian->id)->where('user_id', $user->id)->exists();
        $hasil = HasilUjian::firstOrCreate(
            ['ujian_id' => $ujian->id, 'user_id' => $user->id],
            [
                'mulai_at' => now(),
                'skor' => 0,
                'skor_maks' => $ujian->soal->sum('bobot'),
                'status' => 'berlangsung',
            ]
        );
        if ($hasil->status !== 'berlangsung') {
            return response()->json(['message' => 'Ujian ini sudah diselesaikan.', 'data' => $hasil], 409);
        }

        return response()->json([
            'message' => $sudahAda ? 'Melanjutkan ujian.' : 'Ujian dimulai.',
            'data' => [
                'hasil_id' => $hasil->id,
                'mulai_at' => $hasil->mulai_at,
                'batas_waktu' => $this->batasWaktu($ujian, $hasil),
            ],
        ], $sudahAda ? 200 : 201);
    }

    public function answer(Request $request, $ujianId, $soalId): JsonResponse
    {
        $ujian = Ujian::findOrFail($ujianId);
        $user = $request->user();
        if (! $this->anggotaKelas($ujian->kelas_id, $user->id)) {
            return response()->json(['message' => 'Kamu tidak tergabung di kelas ini.'], 403);
        }
        $hasil = $ujian->hasil()->where('user_id', $user->id)->firstOrFail();
        $soal = $ujian->soal()->findOrFail($soalId);
        if ($hasil->status !== 'berlangsung' || $this->waktuHabis($ujian, $hasil)) {
            return response()->json(['message' => 'Waktu untuk menjawab soal telah berakhir.'], 409);
        }

        if ($soal->jenis === 'pilihan_ganda') {
            $data = $request->validate([
                'opsi_soal_id' => ['required', 'integer', Rule::exists('opsi_soals', 'id')->where('soal_id', $soal->id)],
            ]);
            $answer = JawabanSiswa::updateOrCreate(
                ['hasil_ujian_id' => $hasil->id, 'soal_id' => $soal->id],
                ['opsi_soal_id' => $data['opsi_soal_id'], 'jawaban_essay' => null, 'is_benar' => null, 'skor' => null]
            );
        } else {
            $data = $request->validate(['jawaban_essay' => ['required', 'string']]);
            $answer = JawabanSiswa::updateOrCreate(
                ['hasil_ujian_id' => $hasil->id, 'soal_id' => $soal->id],
                ['jawaban_essay' => $data['jawaban_essay'], 'opsi_soal_id' => null, 'is_benar' => null, 'skor' => null]
            );
        }

        return response()->json(['message' => 'Jawaban tersimpan.', 'data' => $answer]);
    }

    public function finish(Request $request, $ujianId): JsonResponse
    {
        $ujian = Ujian::with('soal.opsi')->findOrFail($ujianId);
        $user = $request->user();
        if (! $this->anggotaKelas($ujian->kelas_id, $user->id)) {
            return response()->json(['message' => 'Kamu tidak tergabung di kelas ini.'], 403);
        }

        $hasil = $ujian->hasil()->where('user_id', $user->id)->firstOrFail();
        if ($hasil->status !== 'berlangsung') {
            return response()->json(['message' => 'Ujian sudah diselesaikan.', 'data' => $hasil], 409);
        }

        $essays = false;
        $score = 0;
        DB::transaction(function () use ($ujian, $hasil, &$essays, &$score): void {
            foreach ($ujian->soal as $soal) {
                $answer = JawabanSiswa::firstOrCreate(
                    ['hasil_ujian_id' => $hasil->id, 'soal_id' => $soal->id],
                    ['is_benar' => null, 'skor' => null]
                );
                if ($soal->jenis === 'essay') {
                    $essays = true;

                    continue;
                }

                $correct = $soal->opsi->firstWhere('is_correct', true);
                $isCorrect = $correct && (int) $answer->opsi_soal_id === (int) $correct->id;
                $points = $isCorrect ? (int) $soal->bobot : 0;
                $answer->update(['is_benar' => $isCorrect, 'skor' => $points]);
                $score += $points;
            }

            $hasil->update([
                'skor' => $score,
                'skor_maks' => $ujian->soal->sum('bobot'),
                'selesai_at' => now(),
                'status' => $essays ? 'menunggu_penilaian' : 'selesai',
            ]);
        });

        return response()->json([
            'message' => $essays ? 'Ujian dikumpulkan dan menunggu penilaian essay.' : 'Ujian berhasil dikumpulkan.',
            'data' => $hasil->fresh(),
        ]);
    }

    public function results(Request $request, $ujianId): JsonResponse
    {
        $ujian = Ujian::findOrFail($ujianId);
        if (! $this->guruPemilik($ujian, $request)) {
            return response()->json(['message' => 'Anda bukan guru pengampu ujian ini.'], 403);
        }

        return response()->json([
            'data' => $ujian->hasil()->with('siswa:id,nama,email,nis', 'jawaban.soal')->latest('mulai_at')->get(),
        ]);
    }

    public function myResult(Request $request, $ujianId): JsonResponse
    {
        $ujian = Ujian::findOrFail($ujianId);
        $user = $request->user();
        if (! $this->anggotaKelas($ujian->kelas_id, $user->id)) {
            return response()->json(['message' => 'Kamu tidak tergabung di kelas ini.'], 403);
        }
        $hasil = $ujian->hasil()->where('user_id', $user->id)->with('jawaban.soal')->first();
        if ($hasil && $hasil->status !== 'berlangsung' && ! $ujian->tampilkan_hasil) {
            return response()->json(['message' => 'Hasil ujian belum dapat dilihat.'], 403);
        }
        if ($hasil) {
            $hasil->load('jawaban.soal');
            $hasil->jawaban->each(function (JawabanSiswa $jawaban): void {
                $jawaban->soal?->makeHidden('kunci_essay');
            });
        }

        return response()->json(['data' => $hasil]);
    }

    public function gradeEssay(Request $request, $ujianId, $hasilId, $soalId): JsonResponse
    {
        $ujian = Ujian::findOrFail($ujianId);
        if (! $this->guruPemilik($ujian, $request)) {
            return response()->json(['message' => 'Anda bukan guru pengampu ujian ini.'], 403);
        }
        $hasil = $ujian->hasil()->findOrFail($hasilId);
        $soal = $ujian->soal()->where('jenis', 'essay')->findOrFail($soalId);
        $data = $request->validate([
            'skor' => ['required', 'numeric', 'min:0', 'max:'.$soal->bobot],
            'catatan' => ['nullable', 'string'],
        ]);

        $answer = $hasil->jawaban()->where('soal_id', $soal->id)->firstOrFail();
        DB::transaction(function () use ($answer, $data, $hasil, $ujian): void {
            $answer->update([
                'skor' => $data['skor'],
                'is_benar' => null,
                'catatan' => $data['catatan'] ?? null,
            ]);

            $answers = $hasil->jawaban()->with('soal')->get();
            $hasUngradedEssay = $answers->contains(
                fn (JawabanSiswa $item) => $item->soal->jenis === 'essay' && $item->skor === null
            );
            $score = $answers->sum(fn (JawabanSiswa $item) => (float) ($item->skor ?? 0));
            $hasil->update([
                'skor' => $score,
                'skor_maks' => $ujian->soal()->sum('bobot'),
                'status' => $hasUngradedEssay ? 'menunggu_penilaian' : 'selesai',
            ]);
        });

        return response()->json(['message' => 'Essay berhasil dinilai.', 'data' => $hasil->fresh()]);
    }

    private function anggotaKelas($kelasId, $userId): bool
    {
        return KelasUser::where('kelas_id', $kelasId)->where('user_id', $userId)->exists();
    }

    private function bolehAkses(Ujian $ujian, $user): bool
    {
        return $ujian->kelas && $ujian->kelas->isActive() && (
            ($user->role === 'guru' && (int) $ujian->kelas->guru_id === (int) $user->id)
            || ($user->role === 'siswa' && $this->anggotaKelas($ujian->kelas_id, $user->id))
        );
    }

    private function guruPemilik(Ujian $ujian, Request $request): bool
    {
        return $request->user()->role === 'guru'
            && $ujian->kelas
            && $ujian->kelas->isActive()
            && (int) $ujian->kelas->guru_id === (int) $request->user()->id;
    }

    private function batasWaktu(Ujian $ujian, HasilUjian $hasil)
    {
        $durasiSelesai = $ujian->durasi_menit ? $hasil->mulai_at->copy()->addMinutes($ujian->durasi_menit) : null;
        if (! $ujian->waktu_selesai) {
            return $durasiSelesai;
        }

        return $durasiSelesai ? min($durasiSelesai, $ujian->waktu_selesai) : $ujian->waktu_selesai;
    }

    private function waktuHabis(Ujian $ujian, HasilUjian $hasil): bool
    {
        $batas = $this->batasWaktu($ujian, $hasil);

        return $batas !== null && now()->greaterThan($batas);
    }
}
