<?php

namespace Database\Seeders;

use App\Models\PjuPerbaikan;
use App\Models\PjuTitik;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

/**
 * Riwayat perbaikan contoh untuk titik PJU. Relasi memakai kode_pju dan username,
 * bukan ID, agar tetap benar di database lain. Aman dijalankan ulang.
 */
class PjuPerbaikanSeeder extends Seeder
{
    public function run(): void
    {
        $teknisiId = User::where('username', 'admin')->value('id');

        $tanggal = Carbon::parse('2026-12-10 21:55:40');

        $riwayat = [
            ['kode_pju' => 'PJU-JBI-000001'],
            ['kode_pju' => 'PJU-JBI-000002'],
            ['kode_pju' => 'PJU-JBI-000003'],
        ];

        foreach ($riwayat as $item) {
            $pjuId = PjuTitik::where('kode_pju', $item['kode_pju'])->value('id');

            if (! $pjuId || ! $teknisiId) {
                continue;
            }

            PjuPerbaikan::updateOrCreate(
                ['pju_id' => $pjuId, 'tanggal_perbaikan' => $tanggal],
                [
                    'teknisi_id' => $teknisiId,
                    'jenis_tindakan' => 'ganti_lampu',
                    'jumlah_unit' => 1,
                    'sumber_stok' => 'gudang_dinas',
                    'catatan_teknis' => 'Data contoh riwayat perbaikan.',
                    'status_pasca_perbaikan' => 'menyala_normal',
                ],
            );
        }
    }
}
