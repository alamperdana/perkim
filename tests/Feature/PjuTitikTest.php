<?php

namespace Tests\Feature;

use App\Models\PetaWilayah;
use App\Models\PjuFoto;
use App\Models\PjuPanel;
use App\Models\PjuTitik;
use App\Models\RefJenisJalan;
use App\Models\RefJenisLampu;
use App\Models\RefJenisTiang;
use App\Models\RefKondisi;
use App\Models\RefStatusLampu;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PjuTitikTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutMiddleware(PreventRequestForgery::class);

        // Cache menu bisa menyimpan objek lama (__PHP_Incomplete_Class) dan merusak layout.
        Cache::forget('menus');
    }

    private function superAdmin(): User
    {
        $role = Role::firstOrCreate(['name' => 'super admin']);
        $user = User::factory()->create();
        $user->assignRole($role);

        return $user;
    }

    private function payload(array $override = []): array
    {
        return array_merge([
            'kode_pju' => 'PJU-JBI-00123',
            'nama_pju' => 'PJU Simpang Sudirman',
            'nama_jalan' => 'Jl. Jenderal Sudirman',
            'kategori' => 'jalan',
            'sumber_daya' => 'pln',
            'panel_id' => $this->panel()->id,
            'wilayah_id' => $this->wilayah()->id,
            'lat' => -1.6101229,
            'lng' => 103.6131203,
            'alamat_lokasi' => 'Jl. Jenderal Sudirman No. 12',
            'rt' => '001',
            'rw' => '005',
            'jenis_jalan_id' => $this->referensi(RefJenisJalan::class)->id,
            'jenis_tiang_id' => $this->referensi(RefJenisTiang::class)->id,
            'tinggi_tiang_m' => 9.0,
            'jenis_lengan' => 'single',
            'jenis_lampu_id' => $this->referensi(RefJenisLampu::class)->id,
            'jumlah_mata_lampu' => 1,
            'daya_watt' => 90,
            'tahun_pasang' => 2024,
            'masa_garansi_bulan' => 36,
            'status_lampu_id' => $this->referensi(RefStatusLampu::class)->id,
            'kondisi_fisik_id' => $this->referensi(RefKondisi::class)->id,
            'is_aktif' => true,
        ], $override);
    }

    private function panel(): PjuPanel
    {
        return PjuPanel::firstOrCreate(
            ['kode_panel' => 'PNL-JBI-0045'],
            [
                'nama_panel' => 'Panel Walisongo',
                'id_pelanggan_pln' => '520012345678',
                'nomor_meter' => 'MTR-001',
                'daya_va' => 2200,
                'jenis_tarif' => 'meterisasi',
                'lat' => -1.6101229,
                'lng' => 103.6131203,
                'wilayah_id' => $this->wilayah()->id,
                'alamat_lokasi' => 'Jl. Walisongo No. 5',
                'rt' => '001',
                'rw' => '002',
                'status_panel' => 'normal',
            ],
        );
    }

    private function wilayah(): PetaWilayah
    {
        return PetaWilayah::firstOrCreate(
            ['nama' => 'Kelurahan Uji Payload', 'level' => 'kelurahan'],
            [
                'nama_kabkota' => 'Kota Jambi',
                'nama_kecamatan' => 'Jambi Selatan',
                'lat' => -1.6,
                'lng' => 103.6,
                'geometry' => ['type' => 'MultiPolygon', 'coordinates' => []],
            ],
        );
    }

    /** Baris referensi dibuat per model dengan kode unik agar tidak bentrok antar pemanggilan. */
    private function referensi(string $model): object
    {
        $kode = strtolower(class_basename($model)).'-uji';

        return $model::firstOrCreate(['kode' => $kode], ['nama' => class_basename($model).' Uji']);
    }

    public function test_halaman_lpju_dapat_dibuka(): void
    {
        $this->actingAs($this->superAdmin())->get('/lpju')->assertOk();
    }

    public function test_index_lpju_mengirim_data_paginasi(): void
    {
        PjuTitik::create($this->payload());

        $this->actingAs($this->superAdmin())
            ->get('/lpju')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('pju/lpju')
                ->has('daftarLpju.data', 1)
                ->where('daftarLpju.data.0.kode_pju', 'PJU-JBI-00123')
            );
    }

    public function test_datatable_lpju_menampilkan_relasi(): void
    {
        $wilayah = PetaWilayah::create([
            'level' => 'kelurahan',
            'nama' => 'Kelurahan Uji',
            'nama_kabkota' => 'Kota Uji',
            'lat' => -1.6101229,
            'lng' => 103.6131203,
            'geometry' => ['type' => 'Point', 'coordinates' => [103.6131203, -1.6101229]],
        ]);
        $status = RefStatusLampu::create(['kode' => 'menyala', 'nama' => 'Menyala', 'warna_marker_hex' => '#16a34a']);
        $kondisi = RefKondisi::create(['kode' => 'baik', 'nama' => 'Baik']);

        PjuTitik::create($this->payload([
            'wilayah_id' => $wilayah->id,
            'status_lampu_id' => $status->id,
            'kondisi_fisik_id' => $kondisi->id,
        ]));

        $this->actingAs($this->superAdmin())
            ->get('/lpju')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('daftarLpju.data.0.wilayah_nama', 'Kelurahan Uji')
                ->where('daftarLpju.data.0.status_lampu_nama', 'Menyala')
                ->where('daftarLpju.data.0.kondisi_fisik_nama', 'Baik')
            );
    }

    public function test_tambah_lpju(): void
    {
        $this->actingAs($this->superAdmin())
            ->post('/lpju', $this->payload())
            ->assertRedirect('/lpju')
            ->assertSessionHas('success');

        $this->assertDatabaseHas('pju_titik', ['kode_pju' => 'PJU-JBI-00123']);
    }

    public function test_tambah_lpju_menyimpan_foto_aset(): void
    {
        Storage::fake('local');

        $this->actingAs($this->superAdmin())
            ->post('/lpju', $this->payload([
                'foto' => [UploadedFile::fake()->image('tiang.jpg', 800, 600)],
            ]))
            ->assertRedirect('/lpju')
            ->assertSessionHasNoErrors();

        $titik = PjuTitik::where('kode_pju', 'PJU-JBI-00123')->firstOrFail();
        $foto = PjuFoto::where('titik_id', $titik->id)->firstOrFail();

        $this->assertSame('aset_lampu', $foto->kategori_foto);
        $this->assertNull($foto->panel_id);
        $this->assertSame('image/webp', $foto->mime_type);
        Storage::disk('local')->assertExists($foto->path);
    }

    public function test_foto_lpju_dibatasi_lima_berkas(): void
    {
        Storage::fake('local');

        $berkas = [];

        for ($i = 1; $i <= 6; $i++) {
            $berkas[] = UploadedFile::fake()->image("tiang-{$i}.jpg", 400, 300);
        }

        $this->actingAs($this->superAdmin())
            ->post('/lpju', $this->payload(['foto' => $berkas]))
            ->assertSessionHasErrors(['foto' => 'Maksimal 5 foto per data.']);

        $this->assertDatabaseMissing('pju_titik', ['kode_pju' => 'PJU-JBI-00123']);
    }

    public function test_tambah_lpju_tanpa_foto_tetap_tersimpan(): void
    {
        $this->actingAs($this->superAdmin())
            ->post('/lpju', $this->payload())
            ->assertRedirect('/lpju')
            ->assertSessionHasNoErrors();

        $this->assertSame(0, PjuFoto::count());
    }

    public function test_kode_pju_harus_unik(): void
    {
        PjuTitik::create($this->payload());

        $this->actingAs($this->superAdmin())
            ->post('/lpju', $this->payload())
            ->assertSessionHasErrors(['kode_pju']);
    }

    public function test_ubah_lpju_dengan_kode_sama_tidak_gagal_unik(): void
    {
        $titik = PjuTitik::create($this->payload());

        $this->actingAs($this->superAdmin())
            ->put("/lpju/{$titik->id}", $this->payload(['daya_watt' => 90]))
            ->assertSessionHasNoErrors()
            ->assertRedirect('/lpju')
            ->assertSessionHas('success');

        $this->assertDatabaseHas('pju_titik', ['id' => $titik->id, 'daya_watt' => 90]);
    }

    public function test_semua_field_lpju_wajib_diisi(): void
    {
        $wajib = [
            'kode_pju', 'nama_pju', 'kategori', 'sumber_daya', 'panel_id', 'wilayah_id',
            'lat', 'lng', 'nama_jalan', 'alamat_lokasi', 'rt', 'rw', 'jenis_jalan_id',
            'jenis_tiang_id', 'tinggi_tiang_m', 'jenis_lengan', 'jenis_lampu_id',
            'jumlah_mata_lampu', 'daya_watt', 'tahun_pasang', 'masa_garansi_bulan',
            'status_lampu_id', 'kondisi_fisik_id',
        ];

        $kosong = array_fill_keys($wajib, null);

        $this->actingAs($this->superAdmin())
            ->post('/lpju', $this->payload($kosong))
            ->assertSessionHasErrors($wajib);
    }

    public function test_hapus_lpju_soft_delete(): void
    {
        $titik = PjuTitik::create($this->payload());

        $this->actingAs($this->superAdmin())
            ->delete("/lpju/{$titik->id}")
            ->assertRedirect('/lpju')
            ->assertSessionHas('success');

        $this->assertSoftDeleted('pju_titik', ['id' => $titik->id]);
    }
}
