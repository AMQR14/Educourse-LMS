<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\KelasController;
use App\Http\Controllers\TugasController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1')->name('login');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::middleware('role:guru')->group(function () {
        Route::post('/kelas', [KelasController::class, 'store']);
        Route::post('/kelas/{kelasId}/tugas', [TugasController::class, 'store']);
    });

    Route::middleware('role:siswa')->group(function () {
        Route::post('/kelas/join', [KelasController::class, 'join']);
        Route::post('/tugas/{tugasId}/submit', [TugasController::class, 'submit']);
    });

    Route::middleware('role:guru,siswa')->group(function () {
        Route::get('/kelas', [KelasController::class, 'index']);
        Route::get('/kelas/{kelasId}/tugas', [TugasController::class, 'index']);
    });

    Route::get('/admin/ping', fn () => response()->json(['message' => 'Halo Admin']))
        ->middleware('role:admin');
});