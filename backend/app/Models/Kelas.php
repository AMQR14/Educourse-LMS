<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Kelas extends Model
{
    protected $guarded = [
        'id'
    ];

    public function users()
    {
        return $this->hasMany(KelasUser::class, 'kelas_id', 'id');
    }
}
