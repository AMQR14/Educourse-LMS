<?php

namespace App\Http\Controllers;

use App\Models\HasilUjian;
use App\Models\Kelas;
use App\Models\PengumpulanTugas;
use App\Models\Tugas;
use App\Models\Ujian;
use App\Models\Upload;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiswaDashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $siswa = $request->user();
        $user = $siswa->only(['id', 'nama', 'email', 'role']);

        $kelas = Kelas::query()
            ->whereHas('anggota', fn (Builder $q) => $q->where('users.id', $siswa->id))
            ->orderBy('nama')
            ->get(['id', 'guru_id', 'nama', 'deskripsi', 'kode']);

        if ($kelas->isEmpty()) {
            return response()->json(['data' => [
                'user' => $user,
                'kelas' => [],
                'overview' => [
                    'classes' => 0, 'materials' => 0,
                    'tasks_pending' => 0, 'tasks_submitted' => 0, 'tasks_graded' => 0,
                    'exams_available' => 0, 'exams_done' => 0,
                ],
                'upcoming_tasks' => [],
                'upcoming_exams' => [],
                'recent_grades' => [],
            ]]);
        }

        $kelasIds = $kelas->pluck('id');

        // Nama guru: 1 query untuk semua kelas
        $guruNames = User::query()
            ->whereIn('id', $kelas->pluck('guru_id')->filter())
            ->pluck('nama', 'id');

        $kelasNames = $kelas->pluck('nama', 'id');

        // Tugas yang sudah dikumpulkan siswa (1 query)
        $submissions = PengumpulanTugas::query()
            ->where('user_id', $siswa->id)
            ->whereHas('tugas', fn (Builder $q) => $q->whereIn('kelas_id', $kelasIds))
            ->get(['id', 'tugas_id', 'nilai', 'submitted_at', 'terlambat', 'dinilai_at'])
            ->keyBy('tugas_id');

        $tugasBase = Tugas::query()->whereIn('kelas_id', $kelasIds);
        $tasksTotal = (clone $tugasBase)->count();

        $upcomingTasks = (clone $tugasBase)
            ->whereNotIn('id', $submissions->keys())
            ->orderByRaw('tenggat IS NULL')
            ->orderBy('tenggat')
            ->limit(5)
            ->get(['id', 'kelas_id', 'judul', 'tenggat', 'nilai_maks'])
            ->map(fn ($t) => [
                ...$t->toArray(),
                'kelas_nama' => $kelasNames[$t->kelas_id] ?? null,
            ])
            ->values();

        $ujianBase = Ujian::query()
            ->whereIn('kelas_id', $kelasIds)
            ->where('is_published', true);

        // Hasil ujian siswa (1 query)
        $hasil = HasilUjian::query()
            ->where('user_id', $siswa->id)
            ->whereIn('ujian_id', (clone $ujianBase)->select('id'))
            ->get(['ujian_id', 'status', 'skor', 'skor_maks'])
            ->keyBy('ujian_id');

        $upcomingExams = (clone $ujianBase)
            ->where(function (Builder $q) {
                $q->whereNull('waktu_selesai')->orWhere('waktu_selesai', '>=', now());
            })
            ->orderByRaw('waktu_mulai IS NULL')
            ->orderBy('waktu_mulai')
            ->limit(5)
            ->get(['id', 'kelas_id', 'judul', 'waktu_mulai', 'waktu_selesai', 'durasi_menit', 'tampilkan_hasil'])
            ->map(fn ($u) => [
                ...$u->toArray(),
                'kelas_nama' => $kelasNames[$u->kelas_id] ?? null,
                'status_saya' => $hasil[$u->id]->status ?? 'belum_mulai',
            ])
            ->values();

        $recentGrades = PengumpulanTugas::query()
            ->where('user_id', $siswa->id)
            ->whereNotNull('nilai')
            ->whereHas('tugas', fn (Builder $q) => $q->whereIn('kelas_id', $kelasIds))
            ->with('tugas:id,judul,nilai_maks')
            ->orderByDesc('dinilai_at')
            ->limit(5)
            ->get(['id', 'tugas_id', 'nilai', 'catatan', 'dinilai_at'])
            ->map(fn ($p) => [
                'id' => $p->id,
                'tugas_id' => $p->tugas_id,
                'judul' => $p->tugas?->judul,
                'nilai' => $p->nilai,
                'nilai_maks' => $p->tugas?->nilai_maks,
                'catatan' => $p->catatan,
                'dinilai_at' => $p->dinilai_at,
            ])
            ->values();

        return response()->json([
            'data' => [
                'user' => $user,
                'kelas' => $kelas->map(fn ($k) => [
                    'id' => $k->id,
                    'nama' => $k->nama,
                    'deskripsi' => $k->deskripsi,
                    'kode' => $k->kode,
                    'guru_nama' => $guruNames[$k->guru_id] ?? null,
                ])->values(),
                'overview' => [
                    'classes' => $kelas->count(),
                    'materials' => Upload::query()->whereIn('kelas_id', $kelasIds)->count(),
                    'tasks_pending' => $tasksTotal - $submissions->count(),
                    'tasks_submitted' => $submissions->count(),
                    'tasks_graded' => $submissions->whereNotNull('nilai')->count(),
                    'exams_available' => (clone $ujianBase)->count(),
                    'exams_done' => $hasil->where('status', 'selesai')->count(),
                ],
                'upcoming_tasks' => $upcomingTasks,
                'upcoming_exams' => $upcomingExams,
                'recent_grades' => $recentGrades,
            ],
        ]);
    }
}