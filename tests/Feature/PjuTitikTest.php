<?php

namespace Tests\Feature;

use App\Models\PetaWilayah;
use App\Models\PjuTitik;
use App\Models\RefKondisi;
use App\Models\RefStatusLampu;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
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
            'kategori' => 'jalan',
            'sumber_daya' => 'pln',
            'lat' => -1.6101229,
            'lng' => 103.6131203,
            'jumlah_mata_lampu' => 1,
            'is_aktif' => true,
        ], $override);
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
