<?php

namespace Tests\Feature;

use App\Models\Kelas;
use App\Models\LoginLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_successful_login_is_logged_but_failed_login_is_not(): void
    {
        $user = $this->buatUser('siswa');

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password123',
        ])->assertOk();

        $this->assertDatabaseHas('login_logs', [
            'user_id' => $user->id,
            'email' => $user->email,
            'role' => 'siswa',
        ]);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'incorrect-password',
        ])->assertUnprocessable();

        $this->assertDatabaseCount('login_logs', 1);
    }

    public function test_admin_analytics_includes_active_users_and_class_enrollments(): void
    {
        $admin = $this->buatUser('admin');
        $guru = $this->buatUser('guru');
        $siswa = $this->buatUser('siswa');
        $kelas = Kelas::create([
            'guru_id' => $guru->id,
            'nama' => 'Kelas Analitik',
            'kode' => strtoupper(substr(uniqid(), -6)),
        ]);
        $kelas->anggota()->attach($siswa->id, ['role' => 'siswa']);

        $siswa->createToken('student-session');
        PersonalAccessToken::query()
            ->where('tokenable_id', $siswa->id)
            ->firstOrFail()
            ->forceFill(['last_used_at' => now()])
            ->save();
        $adminToken = $admin->createToken('admin-session')->plainTextToken;

        $this->withToken($adminToken)
            ->getJson('/api/admin/analytics')
            ->assertOk()
            ->assertJsonPath('data.overview.users', 3)
            ->assertJsonPath('data.overview.active_users', 2)
            ->assertJsonPath('data.enrollments_by_class.0.label', 'Kelas Analitik')
            ->assertJsonPath('data.enrollments_by_class.0.total', 1);
    }

    public function test_login_history_can_be_searched_and_is_admin_only(): void
    {
        $admin = $this->buatUser('admin');
        LoginLog::create([
            'user_id' => null,
            'nama' => 'Siswa Contoh',
            'email' => 'contoh@example.test',
            'role' => 'siswa',
            'logged_in_at' => now(),
        ]);
        LoginLog::create([
            'user_id' => null,
            'nama' => 'Guru Contoh',
            'email' => 'guru@example.test',
            'role' => 'guru',
            'logged_in_at' => now()->subMinute(),
        ]);

        Sanctum::actingAs($admin);
        $this->getJson('/api/admin/login-logs?search=contoh&role=siswa')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.email', 'contoh@example.test');

        Sanctum::actingAs($this->buatUser('siswa'));
        $this->getJson('/api/admin/login-logs')->assertForbidden();
    }

    private function buatUser(string $role): User
    {
        return User::create([
            'nama' => ucfirst($role).' Test',
            'email' => $role.'-'.uniqid().'@example.test',
            'password' => 'password123',
            'role' => $role,
        ]);
    }
}
