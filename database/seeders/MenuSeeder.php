<?php

namespace Database\Seeders;

use App\Models\Konfigurasi\Menu;
use App\Models\Permission;
use App\Traits\HasMenuPermission;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Cache;

class MenuSeeder extends Seeder
{
    use HasMenuPermission;

    public function run(): void
    {
        Cache::forget('menus');
        /**
         * @var Menu $mm
         */
        $mm = Menu::firstOrCreate(['url' => 'rekap'], ['name' => 'Rekap', 'category' => 'DASHBOARD', 'icon' => 'clipboard-check']);
        $this->attachMenuPermission($mm, ['read'], null);

        $mm = Menu::firstOrCreate(['url' => 'konfigurasi'], ['name' => 'Konfigurasi', 'category' => 'MASTER DATA', 'icon' => 'settings']);
        $this->attachMenuPermission($mm, ['read'], null);

        $sm = $mm->subMenus()->create(['name' => 'Pengaturan', 'url' => $mm->url . '/pengaturan', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['create', 'read', 'update', 'delete', 'sort'], null);
        $sm = $mm->subMenus()->create(['name' => 'Menu', 'url' => $mm->url . '/menu', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['create', 'read', 'update', 'delete', 'sort'], null);
        $sm = $mm->subMenus()->create(['name' => 'Role', 'url' => $mm->url . '/roles', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['create', 'read', 'update', 'delete'], null);
        $sm = $mm->subMenus()->create(['name' => 'Permission', 'url' => $mm->url . '/permissions', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['create', 'read', 'update', 'delete'], null);
        $sm = $mm->subMenus()->create(['name' => 'Akses By Role', 'url' => $mm->url . '/akses-role', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['read', 'update'], null);
        $sm = $mm->subMenus()->create(['name' => 'Akses By User', 'url' => $mm->url . '/akses-user', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['read', 'update'], null);
        $sm = $mm->subMenus()->create(['name' => 'Log Aktifitas', 'url' => $mm->url . '/log-activity', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['read'], null);

        $mm = Menu::firstOrCreate(['url' => 'master-data'], ['name' => 'Master Data', 'category' => 'MASTER DATA', 'icon' => 'library-big']);
        $this->attachMenuPermission($mm, ['read'], null);

        $sm = $mm->subMenus()->create(['name' => 'User', 'url' => $mm->url . '/users', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['create', 'read', 'update', 'delete'], null);
        $sm = $mm->subMenus()->create(['name' => 'Tahun Anggaran', 'url' => $mm->url . '/tahun', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['create', 'read', 'update', 'delete'], null);

        $mm = Menu::firstOrCreate(['url' => 'referensi'], ['name' => 'Referensi', 'category' => 'MASTER DATA', 'icon' => 'notebook-pen']);
        $this->attachMenuPermission($mm, ['read'], null);

        $sm = $mm->subMenus()->create(['name' => 'Jenis Jalan', 'url' => $mm->url . '/jenis-jalan', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['create', 'read', 'update', 'delete'], null);
        $sm = $mm->subMenus()->create(['name' => 'Jenis Lampu', 'url' => $mm->url . '/jenis-lampu', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['create', 'read', 'update', 'delete'], null);
        $sm = $mm->subMenus()->create(['name' => 'Jenis Tiang', 'url' => $mm->url . '/jenis-tiang', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['create', 'read', 'update', 'delete'], null);
        $sm = $mm->subMenus()->create(['name' => 'Kondisi PJU', 'url' => $mm->url . '/kondisi-pju', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['create', 'read', 'update', 'delete'], null);
        $sm = $mm->subMenus()->create(['name' => 'Status PJU', 'url' => $mm->url . '/status-pju', 'category' => $mm->category]);
        $this->attachMenuPermission($sm, ['create', 'read', 'update', 'delete'], null);

        $mm = Menu::firstOrCreate(['url' => 'panel'], ['name' => 'KWH Meter PJU', 'category' => 'INFRASTRUKTUR', 'icon' => 'utility-pole']);
        $this->attachMenuPermission($mm, ['create', 'read', 'update', 'delete'], null);
        
        $mm = Menu::firstOrCreate(['url' => 'lpju'], ['name' => 'LPJU Jalan', 'category' => 'INFRASTRUKTUR', 'icon' => 'lightbulb']);
        $this->attachMenuPermission($mm, ['create', 'read', 'update', 'delete'], null);
        
        $mm = Menu::firstOrCreate(['url' => 'perbaikan'], ['name' => 'Perbaikan PJU', 'category' => 'INFRASTRUKTUR', 'icon' => 'wrench']);
        $this->attachMenuPermission($mm, ['create', 'read', 'update', 'delete'], null);
    }
}
