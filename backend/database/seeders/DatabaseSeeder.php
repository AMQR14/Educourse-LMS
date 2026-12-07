<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::create([
            'nama' => 'Admin',
            'email' => 'admin@gmail.com',
            'password' => bcrypt('password'),
            'role' => 'admin',
        ]);

        User::create([
            'nama' => 'Siswa',
            'email' => 'siswa@gmail.com',
            'nis' => '08123456',
            'password' => bcrypt('password'),
            'role' => 'siswa',
        ]);

        User::create([
            'nama' => 'Guru',
            'email' => 'guru@gmail.com',
            'nik' => '08123456',
            'password' => bcrypt('password'),
            'role' => 'guru',
        ]);
    }
}
