<?php

namespace App\Http\Controllers;

use App\Models\HasilUjian;
use App\Models\Kelas;
use App\Models\PengumpulanTugas;
use App\Models\Tugas;
use App\Models\Ujian;
use App\Models\Upload;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GuruDashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $guru = $request->user();
        $user = $guru->only(['id', 'nama', 'email', 'role']);

        $kelas = Kelas::query()
            ->where('guru_id', $guru->id)
            ->withCount(['anggota as siswa_count' => fn (Builder $q) => $q->where('users.role', 'siswa')])
            ->first();

        if (! $kelas) {
            return response()->json(['data' => [
                'user' => $user,
                'kelas' => null,
                'overview' => [
                    'students' => 0, 'materials' => 0, 'tasks' => 0, 'exams' => 0,
                    'submissions_pending' => 0, 'exams_pending' => 0,
                ],
                'recent_tasks' => [],
                'recent_exams' => [],
            ]]);
        }

        $tugasIds = Tugas::query()->select('id')->where('kelas_id', $kelas->id);
        $ujianIds = Ujian::query()->select('id')->where('kelas_id', $kelas->id);

        $recentTasks = Tugas::query()
            ->where('kelas_id', $kelas->id)
            ->latest()
            ->limit(5)
            ->get(['id', 'judul', 'tenggat', 'nilai_maks', 'created_at']);

        $recentExams = Ujian::query()
            ->where('kelas_id', $kelas->id)
            ->latest()
            ->limit(5)
            ->get(['id', 'judul', 'waktu_mulai', 'waktu_selesai', 'durasi_menit', 'is_published', 'created_at']);

        // Jumlah pengumpulan per tugas (1 query untuk semua tugas terbaru)
        $submissionStats = PengumpulanTugas::query()
            ->whereIn('tugas_id', $recentTasks->pluck('id'))
            ->selectRaw('tugas_id, COUNT(*) as total, SUM(nilai IS NULL) as pending')
            ->groupBy('tugas_id')
            ->get()
            ->keyBy('tugas_id');

        // Jumlah hasil per ujian (1 query untuk semua ujian terbaru)
        $examStats = HasilUjian::query()
            ->whereIn('ujian_id', $recentExams->pluck('id'))
            ->selectRaw("ujian_id, COUNT(*) as total, SUM(status = 'menunggu_penilaian') as pending")
            ->groupBy('ujian_id')
            ->get()
            ->keyBy('ujian_id');

        return response()->json([
            'data' => [
                'user' => $user,
                'kelas' => $kelas->only(['id', 'nama', 'siswa_count']),
                'overview' => [
                    'students' => (int) $kelas->siswa_count,
                    'materials' => Upload::query()->where('kelas_id', $kelas->id)->count(),
                    'tasks' => Tugas::query()->where('kelas_id', $kelas->id)->count(),
                    'exams' => Ujian::query()->where('kelas_id', $kelas->id)->count(),
                    'submissions_pending' => PengumpulanTugas::query()
                        ->whereIn('tugas_id', $tugasIds)->whereNull('nilai')->count(),
                    'exams_pending' => HasilUjian::query()
                        ->whereIn('ujian_id', $ujianIds)->where('status', 'menunggu_penilaian')->count(),
                ],
                'recent_tasks' => $recentTasks->map(fn ($t) => [
                    ...$t->toArray(),
                    'submissions_total' => (int) ($submissionStats[$t->id]->total ?? 0),
                    'submissions_pending' => (int) ($submissionStats[$t->id]->pending ?? 0),
                ])->values(),
                'recent_exams' => $recentExams->map(fn ($u) => [
                    ...$u->toArray(),
                    'results_total' => (int) ($examStats[$u->id]->total ?? 0),
                    'results_pending' => (int) ($examStats[$u->id]->pending ?? 0),
                ])->values(),
            ],
        ]);
    }
}