<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Upload extends Model
{
    protected $guarded = [
        'id'
    ];

    public function jawabanSiswa()
    {
        return $this->belongsTo(JawabanSiswa::class, 'jawaban_siswa_id', 'id');
    }
}
