<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kelas', function (Blueprint $table): void {
            $table->index('guru_id');
            $table->dropUnique(['guru_id']);
        });
    }

    public function down(): void
    {
        Schema::table('kelas', function (Blueprint $table): void {
            $table->unique('guru_id');
            $table->dropIndex(['guru_id']);
        });
    }
};
