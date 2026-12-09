<?php

namespace Database\Seeders;

use App\Models\PetaWilayah;
use App\Models\PjuPanel;
use App\Models\PjuTitik;
use App\Models\RefJenisJalan;
use App\Models\RefJenisLampu;
use App\Models\RefJenisTiang;
use App\Models\RefKondisi;
use App\Models\RefStatusLampu;
use Illuminate\Database\Seeder;

class PjuSeeder extends Seeder
{
    /**
     * Data panel dan titik PJU contoh. Relasi memakai kode referensi, bukan ID,
     * agar tetap benar di database lain.
     */
    public function run(): void
    {
        $wilayahId = PetaWilayah::where('level', 'kelurahan')
            ->where('kode_kelurahan', '15.71.01.1012')
            ->value('id');

        $panelWalisongo = PjuPanel::updateOrCreate(['kode_panel' => 'PNL-JBI-00001'], [
            'nama_panel' => 'Panel Walisongo',
            'id_pelanggan_pln' => '123123123123123123',
            'nomor_meter' => '232323',
            'daya_va' => 2200,
            'jenis_tarif' => 'meterisasi',
            'lat' => -1.6092177,
            'lng' => 103.5568402,
            'wilayah_id' => $wilayahId,
            'alamat_lokasi' => 'Jl. Walisongo',
            'rt' => '021',
            'rw' => '000',
            'status_panel' => 'normal',
            'is_aktif' => true,
        ]);

        $panelKedua = PjuPanel::updateOrCreate(['kode_panel' => 'PNL-JBI-00002'], [
            'nama_panel' => 'Panel Walisongo',
            'id_pelanggan_pln' => '123123123123123124',
            'nomor_meter' => '232324',
            'daya_va' => 2200,
            'jenis_tarif' => 'meterisasi',
            'lat' => -1.6126972,
            'lng' => 103.5557389,
            'wilayah_id' => $wilayahId,
            'alamat_lokasi' => 'Jl. Walisongo',
            'rt' => '021',
            'rw' => '000',
            'status_panel' => 'normal',
            'is_aktif' => true,
        ]);

        $jenisLampu = RefJenisLampu::where('kode', 'led')->value('id');
        $jenisTiang = RefJenisTiang::where('kode', 'numpang_tiang_pln')->value('id');
        $statusMenyala = RefStatusLampu::where('kode', 'menyala')->value('id');
        $kondisiBaik = RefKondisi::where('kode', 'baik')->value('id');
        $jalanSekunder = RefJenisJalan::where('kode', 'arteri_sekunder')->value('id');
        $jalanLingkungan = RefJenisJalan::where('kode', 'lingkungan')->value('id');

        $titik = [
            ['kode_pju' => 'PJU-JBI-000001', 'nama_pju' => 'PJU Walisongo', 'panel' => $panelWalisongo, 'lat' => -1.6092358, 'lng' => 103.5568359, 'jenis_jalan_id' => $jalanSekunder],
            ['kode_pju' => 'PJU-JBI-000002', 'nama_pju' => 'PJU Walisongo', 'panel' => $panelWalisongo, 'lat' => -1.6097680, 'lng' => 103.5568272, 'jenis_jalan_id' => $jalanSekunder],
            ['kode_pju' => 'PJU-JBI-000003', 'nama_pju' => 'PJU Bengkel Dharma', 'panel' => $panelWalisongo, 'lat' => -1.6103204, 'lng' => 103.5567252, 'jenis_jalan_id' => $jalanLingkungan],
        ];

        foreach ($titik as $item) {
            PjuTitik::updateOrCreate(['kode_pju' => $item['kode_pju']], [
                'nama_pju' => $item['nama_pju'],
                'kategori' => 'jalan',
                'panel_id' => $item['panel']->id,
                'sumber_daya' => 'pln',
                'lat' => $item['lat'],
                'lng' => $item['lng'],
                'wilayah_id' => $wilayahId,
                'nama_jalan' => 'Jl. Walisongo',
                'alamat_lokasi' => 'Jl. Walisongo',
                'rt' => '021',
                'rw' => '000',
                'jenis_jalan_id' => $item['jenis_jalan_id'],
                'jenis_tiang_id' => $jenisTiang,
                'tinggi_tiang_m' => 10.0,
                'jenis_lengan' => 'single',
                'jenis_lampu_id' => $jenisLampu,
                'jumlah_mata_lampu' => 1,
                'daya_watt' => 90,
                'tahun_pasang' => 2024,
                'masa_garansi_bulan' => 0,
                'status_lampu_id' => $statusMenyala,
                'kondisi_fisik_id' => $kondisiBaik,
                'is_aktif' => true,
            ]);
        }
    }
}
