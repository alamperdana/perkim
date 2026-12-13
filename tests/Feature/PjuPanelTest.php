<?php

namespace Tests\Feature;

use App\Models\PetaWilayah;
use App\Models\PjuFoto;
use App\Models\PjuPanel;
use App\Models\PjuTitik;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PjuPanelTest extends TestCase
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
            'kode_panel' => 'PNL-JBI-0045',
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
            'is_aktif' => true,
        ], $override);
    }

    private function wilayah(): PetaWilayah
    {
        return PetaWilayah::firstOrCreate(
            ['nama' => 'Kelurahan Walisongo', 'level' => 'kelurahan'],
            [
                'nama_kabkota' => 'Kota Jambi',
                'nama_kecamatan' => 'Jambi Selatan',
                'lat' => -1.6,
                'lng' => 103.6,
                'geometry' => ['type' => 'MultiPolygon', 'coordinates' => []],
            ],
        );
    }

    public function test_halaman_panel_dapat_dibuka(): void
    {
        $this->actingAs($this->superAdmin())->get('/panel')->assertOk();
    }

    public function test_index_panel_mengirim_data_paginasi(): void
    {
        PjuPanel::create($this->payload());

        $this->actingAs($this->superAdmin())
            ->get('/panel')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('pju/panel')
                ->has('daftarPanel.data', 1)
                ->where('daftarPanel.data.0.kode_panel', 'PNL-JBI-0045')
                ->where('daftarPanel.data.0.jumlah_titik', 0)
            );
    }

    public function test_index_panel_menghitung_titik_yang_disuplai(): void
    {
        $panel = PjuPanel::create($this->payload());
        PjuTitik::create([
            'kode_pju' => 'PJU-JBI-00123',
            'kategori' => 'jalan',
            'panel_id' => $panel->id,
            'sumber_daya' => 'pln',
            'lat' => -1.6101229,
            'lng' => 103.6131203,
            'jumlah_mata_lampu' => 1,
        ]);

        $this->actingAs($this->superAdmin())
            ->get('/panel')
            ->assertInertia(fn ($page) => $page
                ->where('daftarPanel.data.0.jumlah_titik', 1)
            );
    }

    public function test_tambah_panel(): void
    {
        $this->actingAs($this->superAdmin())
            ->post('/panel', $this->payload())
            ->assertRedirect('/panel')
            ->assertSessionHas('success');

        $this->assertDatabaseHas('pju_panel', ['kode_panel' => 'PNL-JBI-0045', 'is_aktif' => true]);
    }

    public function test_tambah_panel_menyimpan_foto_aset(): void
    {
        Storage::fake('local');

        $this->actingAs($this->superAdmin())
            ->post('/panel', $this->payload([
                'foto' => [UploadedFile::fake()->image('panel.jpg', 800, 600)],
            ]))
            ->assertRedirect('/panel')
            ->assertSessionHasNoErrors();

        $panel = PjuPanel::where('kode_panel', 'PNL-JBI-0045')->firstOrFail();
        $foto = PjuFoto::where('panel_id', $panel->id)->firstOrFail();

        $this->assertSame('aset_panel', $foto->kategori_foto);
        $this->assertNull($foto->titik_id);
        Storage::disk('local')->assertExists($foto->path);
    }

    public function test_foto_panel_ditolak_jika_bukan_gambar(): void
    {
        Storage::fake('local');

        $this->actingAs($this->superAdmin())
            ->post('/panel', $this->payload([
                'foto' => [UploadedFile::fake()->create('dokumen.pdf', 100, 'application/pdf')],
            ]))
            ->assertSessionHasErrors(['foto.0']);

        $this->assertSame(0, PjuFoto::count());
    }

    public function test_kode_panel_harus_unik(): void
    {
        PjuPanel::create($this->payload());

        $this->actingAs($this->superAdmin())
            ->post('/panel', $this->payload())
            ->assertSessionHasErrors(['kode_panel']);
    }

    public function test_ubah_panel_dengan_kode_sama_tidak_gagal_unik(): void
    {
        $panel = PjuPanel::create($this->payload());

        $this->actingAs($this->superAdmin())
            ->put("/panel/{$panel->id}", $this->payload(['status_panel' => 'gangguan']))
            ->assertSessionHasNoErrors()
            ->assertRedirect('/panel')
            ->assertSessionHas('success');

        $this->assertDatabaseHas('pju_panel', ['id' => $panel->id, 'status_panel' => 'gangguan']);
    }

    public function test_jenis_tarif_harus_sesuai_pilihan(): void
    {
        $this->actingAs($this->superAdmin())
            ->post('/panel', $this->payload(['jenis_tarif' => 'gratis']))
            ->assertSessionHasErrors(['jenis_tarif']);
    }

    public function test_field_wajib_panel_menampilkan_pesan_saat_kosong(): void
    {
        $wajib = [
            'kode_panel', 'nama_panel', 'id_pelanggan_pln', 'nomor_meter', 'daya_va',
            'jenis_tarif', 'lat', 'lng', 'wilayah_id', 'alamat_lokasi', 'rt', 'rw', 'status_panel',
        ];

        $kosong = array_fill_keys($wajib, '');

        $this->actingAs($this->superAdmin())
            ->post('/panel', $kosong)
            ->assertSessionHasErrors($wajib)
            ->assertSessionHasErrors(['id_pelanggan_pln' => 'ID pelanggan PLN wajib diisi.']);
    }

    public function test_panel_tersimpan_dengan_semua_field_terisi(): void
    {
        $this->actingAs($this->superAdmin())
            ->post('/panel', $this->payload([
                'nama_panel' => 'Panel Walisongo',
                'alamat_lokasi' => 'Jl. Walisongo No. 5',
                'rt' => '001',
                'rw' => '002',
            ]))
            ->assertSessionHasNoErrors()
            ->assertRedirect('/panel');

        $this->assertDatabaseHas('pju_panel', ['kode_panel' => 'PNL-JBI-0045', 'rt' => '001', 'rw' => '002']);
    }

    public function test_hapus_panel_soft_delete(): void
    {
        $panel = PjuPanel::create($this->payload());

        $this->actingAs($this->superAdmin())
            ->delete("/panel/{$panel->id}")
            ->assertRedirect('/panel')
            ->assertSessionHas('success');

        $this->assertSoftDeleted('pju_panel', ['id' => $panel->id]);
    }
}
