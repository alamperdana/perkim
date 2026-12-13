<?php

namespace Database\Seeders;

use App\Models\Konfigurasi\Menu;
use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Cache;

/**
 * Menu dan permission untuk riwayat perbaikan PJU. Aman dijalankan ulang.
 * Tidak memakai HasMenuPermission karena trait itu memakai Permission::create dan gagal saat dijalankan ulang.
 */
class PerbaikanPjuSeeder extends Seeder
{
    public function run(): void
    {
        Cache::forget('menus');

        $menu = Menu::firstOrCreate(
            ['url' => 'perbaikan'],
            ['name' => 'Perbaikan PJU', 'category' => 'INFRASTRUKTUR', 'icon' => 'wrench'],
        );

        $izin = [];
        foreach (['create', 'read', 'update', 'delete'] as $aksi) {
            $permission = Permission::firstOrCreate(
                ['name' => $aksi.' perbaikan', 'guard_name' => 'web'],
            );
            $permission->menus()->syncWithoutDetaching([$menu->id]);
            $izin[] = $permission;
        }

        // Foto perbaikan hanya boleh dilihat pengguna yang bisa membuka riwayat perbaikan.
        $fotoIzin = Permission::firstOrCreate(['name' => 'read pju/foto', 'guard_name' => 'web']);
        $fotoIzin->menus()->syncWithoutDetaching([$menu->id]);
        $izin[] = $fotoIzin;

        // Role teknisi belum ada di sistem, jadi izin diberikan ke role yang sudah ada.
        foreach (['operator', 'super admin'] as $namaRole) {
            $role = Role::firstOrCreate(['name' => $namaRole, 'guard_name' => 'web']);
            $role->givePermissionTo($izin);
        }
    }
}
