<?php

namespace Database\Seeders;

use App\Models\PjuPerbaikan;
use App\Models\PjuTitik;
use App\Models\User;
use App\Services\Pju\FotoPerbaikanService;
use Illuminate\Database\Seeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/**
 * Foto contoh riwayat perbaikan. Berkas sumber ada di database/seeders/data/pju_foto
 * dan dikompres lewat FotoPerbaikanService, sama seperti unggahan biasa (EXIF dihapus, hash dihitung).
 * Setiap berkas dipetakan ke titik dan kategori sesuai data yang sudah ada. Aman dijalankan ulang.
 */
class PjuFotoSeeder extends Seeder
{
    public function run(): void
    {
        $service = app(FotoPerbaikanService::class);
        $direktori = database_path('seeders/data/pju_foto');
        $uploaderId = User::where('username', 'admin')->value('id');

        // Berkas, kode titik, dan kategori. Urutan sama dengan pju_foto.id saat data dibuat.
        $daftar = [
            ['berkas' => '1.jpg', 'kode_pju' => 'PJU-JBI-000002', 'kategori' => 'sebelum_perbaikan'],
            ['berkas' => '2.jpg', 'kode_pju' => 'PJU-JBI-000003', 'kategori' => 'sesudah_perbaikan'],
            ['berkas' => '3.jpg', 'kode_pju' => 'PJU-JBI-000001', 'kategori' => 'sebelum_perbaikan'],
            ['berkas' => '4.jpg', 'kode_pju' => 'PJU-JBI-000003', 'kategori' => 'sesudah_perbaikan'],
            ['berkas' => '5.jpg', 'kode_pju' => 'PJU-JBI-000003', 'kategori' => 'sesudah_perbaikan'],
            ['berkas' => '6.jpg', 'kode_pju' => 'PJU-JBI-000003', 'kategori' => 'sebelum_perbaikan'],
            ['berkas' => '7.jpg', 'kode_pju' => 'PJU-JBI-000002', 'kategori' => 'sebelum_perbaikan'],
            ['berkas' => '8.jpg', 'kode_pju' => 'PJU-JBI-000002', 'kategori' => 'sesudah_perbaikan'],
            ['berkas' => '9.jpg', 'kode_pju' => 'PJU-JBI-000002', 'kategori' => 'sesudah_perbaikan'],
            ['berkas' => '10.jpg', 'kode_pju' => 'PJU-JBI-000003', 'kategori' => 'sesudah_perbaikan'],
        ];

        foreach ($daftar as $item) {
            $titik = PjuTitik::where('kode_pju', $item['kode_pju'])->first();

            if (! $titik) {
                continue;
            }

            // Riwayat perbaikan yang dibuat PjuPerbaikanSeeder untuk titik ini.
            $perbaikan = PjuPerbaikan::where('pju_id', $titik->id)->orderBy('id')->first();

            if (! $perbaikan) {
                continue;
            }

            $sumber = $direktori.DIRECTORY_SEPARATOR.$item['berkas'];

            if (! is_file($sumber)) {
                continue;
            }

            // Salinan sementara agar UploadedFile bisa dibaca oleh service yang sama dengan unggahan biasa.
            $sementara = tempnam(sys_get_temp_dir(), 'pjufoto');
            copy($sumber, $sementara);

            $berkas = new UploadedFile($sementara, $item['berkas'], 'image/jpeg', null, true);

            $service->simpan($berkas, $perbaikan->id, $item['kategori'], $uploaderId, $titik->id);

            @unlink($sementara);
        }
    }
}
