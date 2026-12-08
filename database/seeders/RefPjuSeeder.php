<?php

namespace Database\Seeders;

use App\Models\RefJenisJalan;
use App\Models\RefJenisLampu;
use App\Models\RefJenisTiang;
use App\Models\RefKondisi;
use App\Models\RefStatusLampu;
use Illuminate\Database\Seeder;

class RefPjuSeeder extends Seeder
{
    /**
     * Referensi PJU sesuai PJU.md bagian 3.
     */
    public function run(): void
    {
        $jenisLampu = [
            ['kode' => 'led', 'nama' => 'LED', 'watt_default' => 90, 'umur_teknis_jam' => 50000],
            ['kode' => 'son_t', 'nama' => 'SON-T', 'watt_default' => 150, 'umur_teknis_jam' => 24000],
            ['kode' => 'merkuri', 'nama' => 'Merkuri', 'watt_default' => 125, 'umur_teknis_jam' => 16000],
            ['kode' => 'lvd', 'nama' => 'LVD', 'watt_default' => 36, 'umur_teknis_jam' => 12000],
            ['kode' => 'solar_all_in_one', 'nama' => 'Solar All-in-One', 'watt_default' => 40, 'umur_teknis_jam' => 30000],
        ];

        $jenisTiang = [
            ['kode' => 'oktagonal_galvanis', 'nama' => 'Oktagonal Galvanis'],
            ['kode' => 'bulat_galvanis', 'nama' => 'Bulat Galvanis'],
            ['kode' => 'beton', 'nama' => 'Beton'],
            ['kode' => 'pipa_besi', 'nama' => 'Pipa Besi'],
            ['kode' => 'numpang_tiang_pln', 'nama' => 'Numpang Tiang PLN'],
        ];

        $statusLampu = [
            ['kode' => 'menyala', 'nama' => 'Menyala', 'warna_marker_hex' => '#16a34a'],
            ['kode' => 'mati_total', 'nama' => 'Mati Total', 'warna_marker_hex' => '#dc2626'],
            ['kode' => 'berkedip', 'nama' => 'Berkedip', 'warna_marker_hex' => '#f59e0b'],
            ['kode' => 'redup', 'nama' => 'Redup', 'warna_marker_hex' => '#eab308'],
            ['kode' => 'menyala_siang', 'nama' => 'Menyala Siang Hari (Photocell Rusak)', 'warna_marker_hex' => '#7c3aed'],
        ];

        $kondisi = [
            ['kode' => 'baik', 'nama' => 'Baik'],
            ['kode' => 'perlu_perbaikan_ringan', 'nama' => 'Perlu Perbaikan Ringan'],
            ['kode' => 'rusak_berat_miring', 'nama' => 'Rusak Berat / Miring'],
            ['kode' => 'roboh', 'nama' => 'Roboh / Membahayakan'],
        ];

        $jenisJalan = [
            ['kode' => 'arteri_primer', 'nama' => 'Arteri Primer'],
            ['kode' => 'arteri_sekunder', 'nama' => 'Arteri Sekunder'],
            ['kode' => 'kolektor', 'nama' => 'Kolektor'],
            ['kode' => 'lokal', 'nama' => 'Lokal'],
            ['kode' => 'lingkungan', 'nama' => 'Lingkungan / Gang'],
        ];

        foreach ($jenisLampu as $item) {
            RefJenisLampu::updateOrCreate(['kode' => $item['kode']], $item);
        }
        foreach ($jenisTiang as $item) {
            RefJenisTiang::updateOrCreate(['kode' => $item['kode']], $item);
        }
        foreach ($statusLampu as $item) {
            RefStatusLampu::updateOrCreate(['kode' => $item['kode']], $item);
        }
        foreach ($kondisi as $item) {
            RefKondisi::updateOrCreate(['kode' => $item['kode']], $item);
        }
        foreach ($jenisJalan as $item) {
            RefJenisJalan::updateOrCreate(['kode' => $item['kode']], $item);
        }
    }
}
