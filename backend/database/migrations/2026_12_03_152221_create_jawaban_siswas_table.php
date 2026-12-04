<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('jawaban_siswa', function (Blueprint $table) {
            $table->id();
            $table->foreignId('hasil_ujian_id')->constrained('hasil_ujian')->cascadeOnDelete();
            $table->foreignId('soal_id')->constrained('soals')->cascadeOnDelete();
            $table->foreignId('opsi_soal_id')->nullable()->constrained('opsi_soals')->nullOnDelete();
            $table->text('jawaban_essay')->nullable();
            $table->boolean('is_benar')->nullable();
            $table->decimal('skor', 5, 2)->nullable();    
            $table->text('catatan')->nullable();
            $table->timestamps();
            $table->unique(['hasil_ujian_id', 'soal_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('jawaban_siswas');
    }
};
