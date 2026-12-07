<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OpsiSoal extends Model
{
    protected $guarded = [
        'id',
    ];

    protected function casts(): array
    {
        return ['is_correct' => 'boolean'];
    }

    public function soal()
    {
        return $this->belongsTo(Soal::class, 'soal_id', 'id');
    }
}
