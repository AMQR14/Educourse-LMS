<?php

use App\Models\LoginLog;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('login-logs:prune', function (): void {
    $cutoff = now()->subYear();
    $deleted = LoginLog::query()
        ->where('logged_in_at', '<', $cutoff)
        ->delete();

    $this->info("Deleted {$deleted} login records older than 12 months.");
})->purpose('Delete login history older than 12 months');

Schedule::command('login-logs:prune')
    ->dailyAt('02:00')
    ->withoutOverlapping();
