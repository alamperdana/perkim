<?php

namespace Tests\Feature;

use App\Models\PetaWilayah;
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
