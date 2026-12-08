<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Soal extends Model
{
    protected $guarded = [
        'id',
    ];

    public function ujian()
    {
        return $this->belongsTo(Ujian::class, 'ujian_id', 'id');
    }

    public function opsi(): HasMany
    {
        return $this->hasMany(OpsiSoal::class, 'soal_id');
    }
}
