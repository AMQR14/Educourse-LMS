<?php

namespace Tests\Feature;

use App\Models\Kelas;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class KelasManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_creates_and_assigns_only_one_class_per_teacher(): void
    {
        $admin = $this->buatUser('admin');
        $guru = $this->buatUser('guru');
        Sanctum::actingAs($admin);

        $this->postJson('/api/kelas', [
            'nama' => 'Kelas A',
            'guru_id' => $guru->id,
        ])->assertCreated()
            ->assertJsonPath('data.guru_id', $guru->id);

        $this->postJson('/api/kelas', [
            'nama' => 'Kelas B',
            'guru_id' => $guru->id,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('guru_id');

        $this->assertSame(1, Kelas::where('guru_id', $guru->id)->count());
    }

    public function test_assigned_teacher_can_rename_but_cannot_create_or_edit_class_settings(): void
    {
        $admin = $this->buatUser('admin');
        $guru = $this->buatUser('guru');
        $kelas = $this->buatKelas($guru);
        Sanctum::actingAs($guru);

        $this->postJson('/api/kelas', [
            'nama' => 'Kelas tambahan',
            'guru_id' => $this->buatUser('guru')->id,
        ])->assertForbidden();

        $this->putJson("/api/kelas/{$kelas->id}", ['nama' => 'Nama baru'])
            ->assertOk()
            ->assertJsonPath('data.nama', 'Nama baru');

        $this->putJson("/api/kelas/{$kelas->id}", ['deskripsi' => 'Diubah guru'])
            ->assertForbidden();
        $this->deleteJson("/api/kelas/{$kelas->id}")
            ->assertForbidden();
        $this->deleteJson("/api/kelas/{$kelas->id}/leave")
            ->assertForbidden();

        Sanctum::actingAs($admin);
        $guruBaru = $this->buatUser('guru');
        $this->putJson("/api/kelas/{$kelas->id}/guru", ['guru_id' => $guruBaru->id])
            ->assertOk()
            ->assertJsonPath('data.guru_id', $guruBaru->id);

        $this->putJson("/api/kelas/{$kelas->id}/guru", ['guru_id' => $guruBaru->id])
            ->assertOk();
    }

    private function buatKelas(User $guru): Kelas
    {
        return Kelas::create([
            'guru_id' => $guru->id,
            'nama' => 'Kelas lama',
            'kode' => strtoupper(substr(uniqid(), -6)),
        ]);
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
