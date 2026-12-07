<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $duplicateGuruIds = DB::table('kelas')
            ->select('guru_id')
            ->whereNotNull('guru_id')
            ->groupBy('guru_id')
            ->havingRaw('COUNT(*) > 1')
            ->pluck('guru_id');

        if ($duplicateGuruIds->isNotEmpty()) {
            throw new RuntimeException(
                'Cannot enforce one class per teacher. Reassign duplicate teacher IDs in kelas first: '
                .$duplicateGuruIds->implode(', ')
            );
        }

        Schema::table('kelas', function (Blueprint $table): void {
            $table->unique('guru_id');
        });
    }

    public function down(): void
    {
        Schema::table('kelas', function (Blueprint $table): void {
            $table->dropUnique(['guru_id']);
        });
    }
};
