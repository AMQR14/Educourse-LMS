<?php

use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\KelasController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\TugasController;
use App\Http\Controllers\UjianController;
use App\Http\Controllers\UploadController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1')->name('login');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/users/{user}/profile-picture', [ProfileController::class, 'userPicture']);

    Route::middleware('role:admin')->group(function () {
        Route::get('/admin/analytics', [AdminDashboardController::class, 'analytics']);
        Route::get('/admin/login-logs', [AdminDashboardController::class, 'loginLogs']);
        Route::post('/kelas', [KelasController::class, 'store']);
        Route::delete('/kelas/{kelasId}', [KelasController::class, 'destroy']);
        Route::put('/kelas/{kelasId}/guru', [KelasController::class, 'assignTeacher']);
        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::get('/users/{user}', [UserController::class, 'show']);
        Route::put('/users/{user}', [UserController::class, 'update']);
        Route::delete('/users/{user}', [UserController::class, 'destroy']);
    });

    Route::middleware('role:admin,guru')->group(function () {
        Route::put('/kelas/{kelasId}', [KelasController::class, 'update']);
        Route::get('/kelas/{kelasId}/anggota', [KelasController::class, 'members']);
        Route::get('/kelas/{kelasId}/anggota/tersedia', [KelasController::class, 'availableMembers']);
        Route::post('/kelas/{kelasId}/anggota', [KelasController::class, 'addMember']);
        Route::delete('/kelas/{kelasId}/anggota/{userId}', [KelasController::class, 'removeMember']);
    });

    Route::middleware('role:guru')->group(function () {
        Route::post('/kelas/{kelasId}/tugas', [TugasController::class, 'store']);
        Route::put('/kelas/{kelasId}/tugas/{tugasId}', [TugasController::class, 'update']);
        Route::delete('/kelas/{kelasId}/tugas/{tugasId}', [TugasController::class, 'destroy']);
        Route::get('/tugas/{tugasId}/submissions', [TugasController::class, 'submissions']);
        Route::put('/tugas/{tugasId}/submissions/{pengumpulanId}/grade', [TugasController::class, 'grade']);
        Route::post('/kelas/{kelasId}/ujian', [UjianController::class, 'store']);
        Route::put('/ujian/{ujianId}', [UjianController::class, 'update']);
        Route::delete('/ujian/{ujianId}', [UjianController::class, 'destroy']);
        Route::post('/ujian/{ujianId}/soal', [UjianController::class, 'storeQuestion']);
        Route::put('/ujian/{ujianId}/soal/{soalId}', [UjianController::class, 'updateQuestion']);
        Route::delete('/ujian/{ujianId}/soal/{soalId}', [UjianController::class, 'destroyQuestion']);
        Route::get('/ujian/{ujianId}/hasil', [UjianController::class, 'results']);
        Route::put('/ujian/{ujianId}/hasil/{hasilId}/soal/{soalId}/grade', [UjianController::class, 'gradeEssay']);
        Route::post('/kelas/{kelasId}/uploads', [UploadController::class, 'store']);
        Route::put('/uploads/{uploadId}', [UploadController::class, 'update']);
        Route::delete('/uploads/{uploadId}', [UploadController::class, 'destroy']);
    });

    Route::middleware('role:siswa')->group(function () {
        Route::post('/kelas/join', [KelasController::class, 'join']);
        Route::delete('/kelas/{kelasId}/leave', [KelasController::class, 'leave']);
        Route::post('/tugas/{tugasId}/submit', [TugasController::class, 'submit']);
        Route::post('/ujian/{ujianId}/start', [UjianController::class, 'start']);
        Route::put('/ujian/{ujianId}/jawaban/{soalId}', [UjianController::class, 'answer']);
        Route::post('/ujian/{ujianId}/finish', [UjianController::class, 'finish']);
    });

    Route::middleware('role:guru,siswa')->group(function () {
        Route::get('/profile', [ProfileController::class, 'show']);
        Route::get('/profile/picture', [ProfileController::class, 'picture']);
        Route::post('/profile/picture', [ProfileController::class, 'updatePicture']);
        Route::delete('/profile/picture', [ProfileController::class, 'deletePicture']);
        Route::get('/kelas/{kelasId}/tugas', [TugasController::class, 'index']);
        Route::get('/kelas/{kelasId}/ujian', [UjianController::class, 'index']);
        Route::get('/kelas/{kelasId}/uploads', [UploadController::class, 'index']);
        Route::get('/uploads/{uploadId}', [UploadController::class, 'show']);
        Route::get('/uploads/{uploadId}/download', [UploadController::class, 'download']);
        Route::get('/tugas/{tugasId}', [TugasController::class, 'show']);
        Route::get('/tugas/{tugasId}/download', [TugasController::class, 'downloadTugas']);
        Route::get('/pengumpulan/{pengumpulanId}/download', [TugasController::class, 'downloadSubmission']);
        Route::get('/ujian/{ujianId}', [UjianController::class, 'show']);
        Route::get('/ujian/{ujianId}/hasil-saya', [UjianController::class, 'myResult'])
            ->middleware('role:siswa');
    });

    Route::middleware('role:admin,guru,siswa')->group(function () {
        Route::get('/kelas', [KelasController::class, 'index']);
        Route::get('/kelas/{kelasId}', [KelasController::class, 'show']);
    });

    Route::get('/tugas/{tugasId}/submission', [TugasController::class, 'mySubmission'])
        ->middleware('role:siswa');

    Route::get('/admin/ping', fn () => response()->json(['message' => 'Halo Admin']))
        ->middleware('role:admin');
});
