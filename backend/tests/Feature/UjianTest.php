<?php

namespace Tests\Feature;

use App\Models\HasilUjian;
use App\Models\Kelas;
use App\Models\KelasUser;
use App\Models\OpsiSoal;
use App\Models\Soal;
use App\Models\Ujian;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class UjianTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_can_start_answer_and_finish_an_objective_exam(): void
    {
        [, $siswa, , $ujian, $soal, $correctOption] = $this->buatUjian();

        Sanctum::actingAs($siswa);

        $this->getJson("/api/ujian/{$ujian->id}")
            ->assertOk()
            ->assertJsonMissingPath('data.soal.0.opsi.0.is_correct')
            ->assertJsonMissingPath('data.soal.0.kunci_essay');

        $this->postJson("/api/ujian/{$ujian->id}/start")->assertCreated();
        $this->putJson("/api/ujian/{$ujian->id}/jawaban/{$soal->id}", [
            'opsi_soal_id' => $correctOption->id,
        ])->assertOk();

        $this->postJson("/api/ujian/{$ujian->id}/finish")
            ->assertOk()
            ->assertJsonPath('data.skor', '5.00')
            ->assertJsonPath('data.status', 'selesai');

        $this->getJson("/api/kelas/{$ujian->kelas_id}/ujian")
            ->assertOk()
            ->assertJsonPath('data.0.hasil_saya.status', 'selesai');
    }

    public function test_student_cannot_start_an_unpublished_exam(): void
    {
        [, $siswa, , $ujian] = $this->buatUjian(false);
        Sanctum::actingAs($siswa);

        $this->postJson("/api/ujian/{$ujian->id}/start")->assertStatus(409);
    }

    public function test_essay_result_waits_for_teacher_grading(): void
    {
        $guru = $this->buatUser('guru');
        $siswa = $this->buatUser('siswa');
        $kelas = Kelas::create([
            'guru_id' => $guru->id,
            'nama' => 'Bahasa',
            'kode' => strtoupper(substr(uniqid(), -6)),
        ]);
        KelasUser::create(['kelas_id' => $kelas->id, 'user_id' => $siswa->id, 'role' => 'siswa']);
        $ujian = Ujian::create([
            'user_id' => $guru->id,
            'kelas_id' => $kelas->id,
            'judul' => 'Esai',
            'is_published' => true,
        ]);
        $soal = Soal::create([
            'ujian_id' => $ujian->id,
            'soal' => 'Jelaskan.',
            'jenis' => 'essay',
            'bobot' => 7,
        ]);

        Sanctum::actingAs($siswa);
        $this->postJson("/api/ujian/{$ujian->id}/start")->assertCreated();
        $this->putJson("/api/ujian/{$ujian->id}/jawaban/{$soal->id}", [
            'jawaban_essay' => 'Penjelasan siswa',
        ])->assertOk();
        $this->postJson("/api/ujian/{$ujian->id}/finish")
            ->assertOk()
            ->assertJsonPath('data.status', 'menunggu_penilaian');

        $hasil = HasilUjian::where('ujian_id', $ujian->id)->where('user_id', $siswa->id)->firstOrFail();
        Sanctum::actingAs($guru);
        $this->putJson("/api/ujian/{$ujian->id}/hasil/{$hasil->id}/soal/{$soal->id}/grade", [
            'skor' => 6,
            'catatan' => 'Jelas.',
        ])->assertOk()->assertJsonPath('data.status', 'selesai')
            ->assertJsonPath('data.skor', '6.00');
    }

    private function buatUjian(bool $published = true): array
    {
        $guru = $this->buatUser('guru');
        $siswa = $this->buatUser('siswa');
        $kelas = Kelas::create([
            'guru_id' => $guru->id,
            'nama' => 'Kimia',
            'kode' => strtoupper(substr(uniqid(), -6)),
        ]);
        KelasUser::create(['kelas_id' => $kelas->id, 'user_id' => $siswa->id, 'role' => 'siswa']);
        $ujian = Ujian::create([
            'user_id' => $guru->id,
            'kelas_id' => $kelas->id,
            'judul' => 'Ikatan Kimia',
            'is_published' => $published,
        ]);
        $soal = Soal::create([
            'ujian_id' => $ujian->id,
            'soal' => 'Pertanyaan?',
            'jenis' => 'pilihan_ganda',
            'bobot' => 5,
            'urutan' => 1,
        ]);
        $correctOption = OpsiSoal::create([
            'soal_id' => $soal->id,
            'label' => 'A',
            'teks' => 'Benar',
            'is_correct' => true,
        ]);
        OpsiSoal::create([
            'soal_id' => $soal->id,
            'label' => 'B',
            'teks' => 'Salah',
            'is_correct' => false,
        ]);

        return [$guru, $siswa, $kelas, $ujian, $soal, $correctOption];
    }

    private function buatUser(string $role): User
    {
        return User::create([
            'nama' => ucfirst($role).' Exam',
            'email' => $role.'-'.uniqid().'@example.com',
            'password' => 'password123',
            'role' => $role,
        ]);
    }
}
