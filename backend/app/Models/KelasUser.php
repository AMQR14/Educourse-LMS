<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KelasUser extends Model
{
    protected $guarded = [
        'id'
    ];

    public function kelas()
    {
        return $this->belongsTo(Kelas::class, 'kelas_id', 'id');
    }
}
