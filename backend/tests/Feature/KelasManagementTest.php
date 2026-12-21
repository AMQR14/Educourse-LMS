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

    public function test_admin_can_create_and_assign_multiple_classes_to_same_teacher(): void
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
        ])->assertCreated()
            ->assertJsonPath('data.guru_id', $guru->id);

        $this->assertSame(2, Kelas::where('guru_id', $guru->id)->count());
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

    public function test_draft_class_cannot_be_accessed_by_teacher_or_student_until_activated(): void
    {
        $admin = $this->buatUser('admin');
        $guru = $this->buatUser('guru');
        $siswa = $this->buatUser('siswa');

        Sanctum::actingAs($admin);
        $created = $this->postJson('/api/kelas', [
            'nama' => 'Kelas Draft',
            'guru_id' => $guru->id,
            'status' => 'draft',
        ])->assertCreated()
            ->assertJsonPath('data.status', 'draft');

        $kelasId = $created->json('data.id');
        $kode = $created->json('data.kode');

        $this->postJson("/api/kelas/{$kelasId}/anggota", ['user_id' => $siswa->id])
            ->assertCreated();

        Sanctum::actingAs($guru);
        $this->getJson('/api/kelas')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("/api/kelas/{$kelasId}")->assertForbidden();
        $this->getJson("/api/kelas/{$kelasId}/tugas")->assertForbidden();
        $this->getJson("/api/kelas/{$kelasId}/uploads")->assertForbidden();
        $this->getJson("/api/kelas/{$kelasId}/ujian")->assertForbidden();

        Sanctum::actingAs($siswa);
        $this->getJson('/api/kelas')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson("/api/kelas/{$kelasId}")->assertForbidden();
        $this->postJson('/api/kelas/join', ['kode_kelas' => $kode])->assertForbidden();

        Sanctum::actingAs($admin);
        $this->putJson("/api/kelas/{$kelasId}", ['status' => 'aktif'])
            ->assertOk()
            ->assertJsonPath('data.status', 'aktif');

        Sanctum::actingAs($guru);
        $this->getJson('/api/kelas')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/kelas/{$kelasId}")->assertOk();

        Sanctum::actingAs($siswa);
        $this->getJson('/api/kelas')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/kelas/{$kelasId}")->assertOk();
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
