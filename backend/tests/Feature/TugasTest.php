<?php

namespace Tests\Feature;

use App\Models\Kelas;
use App\Models\KelasUser;
use App\Models\PengumpulanTugas;
use App\Models\Tugas;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TugasTest extends TestCase
{
    use RefreshDatabase;

    public function test_guru_dapat_membuat_dan_memperbarui_tugas_dengan_lampiran(): void
    {
        Storage::fake('local');

        $guru = $this->buatUser('guru');
        $kelas = Kelas::create([
            'guru_id' => $guru->id,
            'nama' => 'Matematika',
            'deskripsi' => null,
            'kode' => 'ABC123',
        ]);

        Sanctum::actingAs($guru);

        $create = $this->postJson("/api/kelas/{$kelas->id}/tugas", [
            'judul' => 'Latihan Aljabar',
            'deskripsi' => 'Kerjakan semua soal.',
            'deadline' => now()->addDay()->toIso8601String(),
            'nilai_maks' => 100,
            'file' => UploadedFile::fake()->create('soal.pdf', 100, 'application/pdf'),
        ]);

        $create->assertCreated()->assertJsonPath('data.judul', 'Latihan Aljabar');
        $tugas = Tugas::firstOrFail();
        Storage::disk('local')->assertExists($tugas->file);

        $update = $this->putJson("/api/kelas/{$kelas->id}/tugas/{$tugas->id}", [
            'judul' => 'Latihan Aljabar Revisi',
            'deadline' => now()->addDays(2)->toIso8601String(),
        ]);

        $update->assertOk()->assertJsonPath('data.judul', 'Latihan Aljabar Revisi');
    }

    public function test_siswa_dapat_mengumpulkan_dan_memperbarui_jawaban(): void
    {
        Storage::fake('local');

        $guru = $this->buatUser('guru');
        $siswa = $this->buatUser('siswa');
        $kelas = Kelas::create([
            'guru_id' => $guru->id,
            'nama' => 'Biologi',
            'kode' => 'BIO123',
        ]);
        KelasUser::create(['kelas_id' => $kelas->id, 'user_id' => $siswa->id, 'role' => 'siswa']);

        $tugas = Tugas::create([
            'user_id' => $guru->id,
            'kelas_id' => $kelas->id,
            'judul' => 'Laporan Sel',
            'text' => null,
            'tenggat' => now()->addDay(),
            'nilai_maks' => 100,
        ]);

        Sanctum::actingAs($siswa);

        $this->postJson("/api/tugas/{$tugas->id}/submit", [
            'jawaban' => 'Jawaban awal',
            'file' => UploadedFile::fake()->create('jawaban.pdf', 100, 'application/pdf'),
        ])->assertOk();

        $pengumpulan = PengumpulanTugas::firstOrFail();
        $this->assertSame('Jawaban awal', $pengumpulan->jawaban);
        Storage::disk('local')->assertExists($pengumpulan->file);

        $this->postJson("/api/tugas/{$tugas->id}/submit", [
            'jawaban' => 'Jawaban diperbarui',
        ])->assertOk();

        $pengumpulan->refresh();
        $this->assertSame('Jawaban diperbarui', $pengumpulan->jawaban);
        $this->assertNotNull($pengumpulan->file);

        $this->getJson("/api/kelas/{$kelas->id}/tugas")
            ->assertOk()
            ->assertJsonPath('data.0.pengumpulan_saya.jawaban', 'Jawaban diperbarui');
    }

    public function test_guru_dapat_melihat_dan_memberi_nilai_pengumpulan(): void
    {
        $guru = $this->buatUser('guru');
        $siswa = $this->buatUser('siswa');
        $kelas = Kelas::create([
            'guru_id' => $guru->id,
            'nama' => 'Fisika',
            'kode' => 'FIS123',
        ]);
        KelasUser::create(['kelas_id' => $kelas->id, 'user_id' => $siswa->id, 'role' => 'siswa']);

        $tugas = Tugas::create([
            'user_id' => $guru->id,
            'kelas_id' => $kelas->id,
            'judul' => 'Gerak',
            'text' => null,
            'tenggat' => now()->addDay(),
            'nilai_maks' => 80,
        ]);

        $pengumpulan = PengumpulanTugas::create([
            'tugas_id' => $tugas->id,
            'user_id' => $siswa->id,
            'jawaban' => 'Jawaban siswa',
            'terlambat' => false,
            'submitted_at' => now(),
        ]);

        Sanctum::actingAs($guru);

        $this->getJson("/api/tugas/{$tugas->id}/submissions")
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->putJson("/api/tugas/{$tugas->id}/submissions/{$pengumpulan->id}/grade", [
            'nilai' => 75,
            'catatan' => 'Bagus.',
        ])->assertOk();

        $pengumpulan->refresh();
        $this->assertEquals(75, $pengumpulan->nilai);
        $this->assertSame('Bagus.', $pengumpulan->catatan);
        $this->assertNotNull($pengumpulan->dinilai_at);
    }

    public function test_siswa_dapat_melihat_pengumpulan_sendiri(): void
    {
        $guru = $this->buatUser('guru');
        $siswa = $this->buatUser('siswa');
        $kelas = Kelas::create([
            'guru_id' => $guru->id,
            'nama' => 'Sejarah',
            'kode' => 'SEJ123',
        ]);
        KelasUser::create(['kelas_id' => $kelas->id, 'user_id' => $siswa->id, 'role' => 'siswa']);

        $tugas = Tugas::create([
            'user_id' => $guru->id,
            'kelas_id' => $kelas->id,
            'judul' => 'Revolusi',
            'tenggat' => now()->addDay(),
        ]);

        PengumpulanTugas::create([
            'tugas_id' => $tugas->id,
            'user_id' => $siswa->id,
            'jawaban' => 'Jawaban saya',
            'terlambat' => false,
            'submitted_at' => now(),
        ]);

        Sanctum::actingAs($siswa);

        $this->getJson("/api/tugas/{$tugas->id}/submission")
            ->assertOk()
            ->assertJsonPath('data.jawaban', 'Jawaban saya');
    }

    private function buatUser(string $role): User
    {
        return User::create([
            'nama' => ucfirst($role).' Test',
            'email' => $role.'-'.uniqid().'@example.com',
            'password' => 'password123',
            'role' => $role,
        ]);
    }
}
