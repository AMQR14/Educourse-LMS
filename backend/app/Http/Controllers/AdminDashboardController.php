<?php

namespace App\Http\Controllers;

use App\Models\HasilUjian;
use App\Models\Kelas;
use App\Models\LoginLog;
use App\Models\PengumpulanTugas;
use App\Models\Tugas;
use App\Models\Ujian;
use App\Models\Upload;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;

class AdminDashboardController extends Controller
{
    public function analytics(): JsonResponse
    {
        $now = now();
        $activeSince = $now->copy()->subMinutes(5);
        $activeTokenQuery = PersonalAccessToken::query()
            ->where('tokenable_type', (new User)->getMorphClass())
            ->whereNotNull('last_used_at')
            ->where('last_used_at', '>=', $activeSince)
            ->where(function (Builder $query) use ($now) {
                $query->whereNull('expires_at')->orWhere('expires_at', '>', $now);
            });
        $activeTokenGroups = (clone $activeTokenQuery)
            ->selectRaw('tokenable_id, MAX(last_used_at) as last_activity_at')
            ->groupBy('tokenable_id')
            ->get();
        $lastActivityByUser = $activeTokenGroups->pluck('last_activity_at', 'tokenable_id');
        $activeUsers = User::query()
            ->whereIn('id', $lastActivityByUser->keys())
            ->get(['id', 'nama', 'email', 'role'])
            ->map(fn ($user) => [
                'id' => $user->id,
                'nama' => $user->nama,
                'email' => $user->email,
                'role' => $user->role,
                'last_activity_at' => $lastActivityByUser->get($user->id),
            ])
            ->sortByDesc('last_activity_at')
            ->values()
            ->take(10);

        $usersByRole = User::query()
            ->selectRaw('role, COUNT(*) as total')
            ->groupBy('role')
            ->pluck('total', 'role');

        $classesCount = Kelas::query()->count();
        $materialsCount = Upload::query()->count();
        $tasksCount = Tugas::query()->count();
        $examsCount = Ujian::query()->count();
        $submissionCount = PengumpulanTugas::query()->count();
        $gradedSubmissionCount = PengumpulanTugas::query()->whereNotNull('nilai')->count();

        $enrollmentsByClass = Kelas::query()
            ->withCount(['anggota as siswa_count' => fn (Builder $query) => $query->where('users.role', 'siswa')])
            ->orderByDesc('siswa_count')
            ->orderBy('nama')
            ->limit(8)
            ->get(['id', 'nama'])
            ->map(fn ($kelas) => [
                'id' => $kelas->id,
                'label' => $kelas->nama,
                'total' => $kelas->siswa_count,
            ]);

        $startDate = CarbonImmutable::today()->subDays(6);
        $loginsByDay = LoginLog::query()
            ->where('logged_in_at', '>=', $startDate)
            ->selectRaw('DATE(logged_in_at) as login_date, COUNT(*) as total')
            ->groupBy('login_date')
            ->pluck('total', 'login_date');
        $loginTrend = collect(range(0, 6))->map(function (int $offset) use ($startDate, $loginsByDay) {
            $date = $startDate->addDays($offset)->toDateString();

            return ['date' => $date, 'total' => (int) $loginsByDay->get($date, 0)];
        });

        $examAttempts = HasilUjian::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return response()->json([
            'data' => [
                'overview' => [
                    'users' => User::query()->count(),
                    'active_users' => $activeTokenGroups->count(),
                    'classes' => $classesCount,
                    'materials' => $materialsCount,
                    'tasks' => $tasksCount,
                    'exams' => $examsCount,
                    'submissions' => $submissionCount,
                    'submissions_pending' => $submissionCount - $gradedSubmissionCount,
                ],
                'users_by_role' => collect(['admin', 'guru', 'siswa'])
                    ->map(fn (string $role) => ['label' => ucfirst($role), 'total' => (int) $usersByRole->get($role, 0)]),
                'content_mix' => [
                    ['label' => 'Kelas', 'total' => $classesCount],
                    ['label' => 'Materi', 'total' => $materialsCount],
                    ['label' => 'Tugas', 'total' => $tasksCount],
                    ['label' => 'Ujian', 'total' => $examsCount],
                ],
                'enrollments_by_class' => $enrollmentsByClass,
                'task_submissions' => [
                    ['label' => 'Menunggu dinilai', 'total' => $submissionCount - $gradedSubmissionCount],
                    ['label' => 'Sudah dinilai', 'total' => $gradedSubmissionCount],
                ],
                'exam_attempts' => collect(['berlangsung', 'menunggu_penilaian', 'selesai'])
                    ->map(fn (string $status) => [
                        'label' => match ($status) {
                            'berlangsung' => 'Berlangsung',
                            'menunggu_penilaian' => 'Menunggu penilaian',
                            default => 'Selesai',
                        },
                        'total' => (int) $examAttempts->get($status, 0),
                    ]),
                'login_trend' => $loginTrend,
                'active_users' => $activeUsers,
                'recent_logins' => LoginLog::query()
                    ->orderByDesc('logged_in_at')
                    ->orderByDesc('id')
                    ->limit(8)
                    ->get(['id', 'user_id', 'nama', 'email', 'role', 'logged_in_at']),
            ],
        ]);
    }

    public function loginLogs(Request $request): JsonResponse
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', 'in:admin,guru,siswa'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = LoginLog::query()->orderByDesc('logged_in_at')->orderByDesc('id');

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function (Builder $builder) use ($search) {
                $builder->where('nama', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->filled('role')) {
            $query->where('role', $request->string('role')->toString());
        }

        $logs = $query->paginate($request->integer('per_page', 20));

        return response()->json([
            'data' => $logs->items(),
            'meta' => [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'per_page' => $logs->perPage(),
                'total' => $logs->total(),
            ],
        ]);
    }
}
