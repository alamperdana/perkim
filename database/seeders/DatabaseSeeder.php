<?php

namespace Database\Seeders;

// use Illuminate\Database\Console\Seeds\WithoutModelEvents;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            RoleSeeder::class, // Referensi
            UserSeeder::class, // Referensi
            MenuSeeder::class, // Referensi
            TahunSeeder::class, // Referensi
            RoleHasPermissionSeeder::class,
            PetaWilayahSeeder::class, // Referensi peta Kota Jambi
            SettingSeeder::class, // Nilai awal menu Pengaturan
            RefPjuSeeder::class, // Referensi PJU (jenis lampu, tiang, status, kondisi, jalan)
            PjuSeeder::class, // Contoh data panel dan titik PJU
            PerbaikanPjuSeeder::class, // Menu dan permission riwayat perbaikan PJU
            PjuPerbaikanSeeder::class, // Contoh riwayat perbaikan PJU
            PjuFotoSeeder::class, // Contoh foto riwayat perbaikan PJU
        ]);
    }
}
