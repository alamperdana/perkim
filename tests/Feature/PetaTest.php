<?php

namespace Tests\Feature;

use App\Models\PetaWilayah;
use App\Models\PjuPanel;
use App\Models\PjuTitik;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PetaTest extends TestCase
{
    use RefreshDatabase;

    public function test_peta_page_is_accessible_without_login(): void
    {
        $response = $this->get('/');

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page->component('peta/index'));
    }

    public function test_dashboard_menampilkan_peta_tanpa_login(): void
    {
        $response = $this->get('/dashboard');

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page->component('peta/index'));
    }

    public function test_peta_data_returns_features_grouped_by_level(): void
    {
        PetaWilayah::create([
            'level' => 'kabkota',
            'nama' => 'Kota Jambi',
            'nama_kabkota' => 'Kota Jambi',
            'lat' => -1.6,
            'lng' => 103.6,
            'geometry' => ['type' => 'MultiPolygon', 'coordinates' => []],
        ]);

        $response = $this->getJson('/peta/data');

        $response->assertOk();
        $response->assertJsonCount(1);
        $response->assertJsonPath('0.type', 'Feature');
        $response->assertJsonPath('0.properties.level', 'kabkota');
        $response->assertJsonPath('0.properties.NAMOBJ', 'Kota Jambi');
    }

    public function test_peta_data_is_empty_when_no_rows(): void
    {
        $response = $this->getJson('/peta/data');

        $response->assertOk();
        $response->assertExactJson([]);
    }

    public function test_peta_panel_mengirim_info_publik_tanpa_data_pelanggan(): void
    {
        $panel = PjuPanel::create([
            'kode_panel' => 'PNL-JBI-0045',
            'nama_panel' => 'Panel Walisongo',
            'id_pelanggan_pln' => '520012345678',
            'nomor_meter' => 'MTR-001',
            'daya_va' => 2200,
            'jenis_tarif' => 'meterisasi',
            'lat' => -1.6101229,
            'lng' => 103.6131203,
            'alamat_lokasi' => 'Jl. Walisongo',
            'rt' => '001',
            'rw' => '002',
            'status_panel' => 'normal',
            'is_aktif' => true,
        ]);

        PjuTitik::create([
            'kode_pju' => 'PJU-JBI-00123',
            'kategori' => 'jalan',
            'panel_id' => $panel->id,
            'sumber_daya' => 'pln',
            'lat' => -1.6101229,
            'lng' => 103.6131203,
            'jumlah_mata_lampu' => 1,
            'is_aktif' => true,
        ]);

        $response = $this->getJson('/peta/panel');

        $response->assertOk();
        $response->assertJsonPath('0.nama_panel', 'Panel Walisongo');
        $response->assertJsonPath('0.rt', '001');
        $response->assertJsonPath('0.rw', '002');
        $response->assertJsonPath('0.daya_va', 2200);
        $response->assertJsonPath('0.jenis_tarif', 'meterisasi');
        $response->assertJsonPath('0.jumlah_titik', 1);
        $response->assertJsonMissing(['id_pelanggan_pln' => '520012345678']);
        $response->assertJsonMissing(['nomor_meter' => 'MTR-001']);
        $this->assertArrayNotHasKey('nomor_meter', $response->json('0'));
        $this->assertArrayNotHasKey('id_pelanggan_pln', $response->json('0'));
    }

    public function test_peta_lpju_mengirim_nama_alamat_dan_info_tiang(): void
    {
        $panel = PjuPanel::create([
            'kode_panel' => 'PNL-JBI-0045',
            'nama_panel' => 'Panel Walisongo',
            'jenis_tarif' => 'meterisasi',
            'lat' => -1.6,
            'lng' => 103.6,
            'status_panel' => 'normal',
            'is_aktif' => true,
        ]);

        PjuTitik::create([
            'kode_pju' => 'PJU-JBI-00123',
            'nama_pju' => 'PJU Walisongo 1',
            'kategori' => 'jalan',
            'panel_id' => $panel->id,
            'sumber_daya' => 'pln',
            'lat' => -1.6101229,
            'lng' => 103.6131203,
            'nama_jalan' => 'Jalan Walisongo',
            'alamat_lokasi' => 'Jl. Walisongo No. 5',
            'rt' => '001',
            'rw' => '002',
            'tinggi_tiang_m' => 7.5,
            'jenis_lengan' => 'single',
            'jumlah_mata_lampu' => 1,
            'daya_watt' => 60,
            'tahun_pasang' => 2019,
            'is_aktif' => true,
        ]);

        $response = $this->getJson('/peta/lpju');

        $response->assertOk();
        $response->assertJsonPath('0.nama_pju', 'PJU Walisongo 1');
        $response->assertJsonPath('0.kode_pju', 'PJU-JBI-00123');
        $response->assertJsonPath('0.kode_panel', 'PNL-JBI-0045');
        $response->assertJsonPath('0.nama_panel', 'Panel Walisongo');
        $response->assertJsonPath('0.alamat_lokasi', 'Jl. Walisongo No. 5');
        $response->assertJsonPath('0.rt', '001');
        $response->assertJsonPath('0.tinggi_tiang_m', 7.5);
        $response->assertJsonPath('0.jenis_lengan', 'single');
        $response->assertJsonPath('0.daya_watt', 60);
        $response->assertJsonPath('0.tahun_pasang', 2019);
    }

    public function test_cari_jalan_menolak_kueri_terlalu_pendek_atau_karakter_berbahaya(): void
    {
        $this->getJson('/peta/cari-jalan?q=ab')->assertUnprocessable()->assertJsonValidationErrors('q');
        $this->getJson('/peta/cari-jalan?q=' . urlencode('a";b x'))->assertUnprocessable()->assertJsonValidationErrors('q');
    }

    public function test_cari_jalan_mengelompokkan_segmen_per_nama(): void
    {
        Http::fake([
            'overpass-api.de/*' => Http::response([
                'elements' => [
                    [
                        'type' => 'way',
                        'id' => 1,
                        'tags' => ['name' => 'Jalan Walisongo', 'highway' => 'tertiary'],
                        'geometry' => [['lat' => -1.6, 'lon' => 103.6], ['lat' => -1.61, 'lon' => 103.61]],
                    ],
                    [
                        'type' => 'way',
                        'id' => 2,
                        'tags' => ['name' => 'Jalan Walisongo', 'highway' => 'tertiary'],
                        'geometry' => [['lat' => -1.61, 'lon' => 103.61], ['lat' => -1.62, 'lon' => 103.62]],
                    ],
                ],
            ]),
        ]);

        $response = $this->getJson('/peta/cari-jalan?q=wali songo');

        $response->assertOk();
        $response->assertJsonCount(1);
        $response->assertJsonPath('0.nama', 'Jalan Walisongo');
        $response->assertJsonCount(2, '0.segmen');
        $response->assertJsonPath('0.segmen.0.0', [103.6, -1.6]);
    }

    public function test_cari_jalan_mengembalikan_503_saat_overpass_gagal(): void
    {
        Http::fake(['overpass-api.de/*' => Http::response('busy', 502)]);

        $response = $this->getJson('/peta/cari-jalan?q=wali songo');

        $response->assertStatus(503);
        $response->assertJsonPath('message', 'Pencarian jalan sedang tidak tersedia. Coba lagi beberapa saat.');
    }
}
