<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JawabanSiswa extends Model
{
    protected $table = 'jawaban_siswa';

    protected $guarded = [
        'id',
    ];

    protected function casts(): array
    {
        return [
            'is_benar' => 'boolean',
            'skor' => 'decimal:2',
        ];
    }

    public function hasil(): BelongsTo
    {
        return $this->belongsTo(HasilUjian::class, 'hasil_ujian_id');
    }

    public function soal(): BelongsTo
    {
        return $this->belongsTo(Soal::class, 'soal_id');
    }

    public function opsi(): BelongsTo
    {
        return $this->belongsTo(OpsiSoal::class, 'opsi_soal_id');
    }
}
