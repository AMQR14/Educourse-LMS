<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Ujian extends Model
{
    use SoftDeletes;

    protected $guarded = [
        'id',
    ];

    protected function casts(): array
    {
        return [
            'waktu_mulai' => 'datetime',
            'waktu_selesai' => 'datetime',
            'acak_soal' => 'boolean',
            'tampilkan_hasil' => 'boolean',
            'is_published' => 'boolean',
        ];
    }

    public function kelas()
    {
        return $this->belongsTo(Kelas::class, 'kelas_id', 'id');
    }

    public function soal(): HasMany
    {
        return $this->hasMany(Soal::class, 'ujian_id');
    }

    public function hasil(): HasMany
    {
        return $this->hasMany(HasilUjian::class, 'ujian_id');
    }

    public function hasilSaya(): HasOne
    {
        return $this->hasOne(HasilUjian::class, 'ujian_id');
    }
}
