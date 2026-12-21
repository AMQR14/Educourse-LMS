<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\SoftDeletes;

class Kelas extends Model
{
    use SoftDeletes;

    public const STATUS_AKTIF = 'aktif';
    public const STATUS_DRAFT = 'draft';

    protected $table = 'kelas';

    protected $guarded = ['id'];

    protected $attributes = [
        'status' => self::STATUS_AKTIF,
    ];

    public function isActive(): bool
    {
        return ($this->status ?? self::STATUS_AKTIF) === self::STATUS_AKTIF;
    }

    public function guru(): BelongsTo
    {
        return $this->belongsTo(User::class, 'guru_id');
    }

    public function anggota(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'kelas_user', 'kelas_id', 'user_id')
            ->withPivot('role')
            ->withTimestamps();
    }

    public function tugas(): HasMany
    {
        return $this->hasMany(Tugas::class);
    }

    public function uploads(): HasMany
    {
        return $this->hasMany(Upload::class);
    }

    public function ujians(): HasMany
    {
        return $this->hasMany(Ujian::class);
    }

    public function submissions(): HasManyThrough
    {
        return $this->hasManyThrough(PengumpulanTugas::class, Tugas::class);
    }
}
