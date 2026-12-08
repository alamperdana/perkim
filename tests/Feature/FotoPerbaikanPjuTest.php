<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\PjuFoto;
use App\Models\Role;
use App\Models\User;
use App\Services\Pju\FotoPerbaikanService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Intervention\Image\Drivers\Imagick\Driver as ImagickDriver;
use Intervention\Image\ImageManager;
use Tests\TestCase;

class FotoPerbaikanPjuTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake(FotoPerbaikanService::DISK);

        // Tabel pju_perbaikan belum dibuat. Tes hanya membutuhkan id yang valid untuk foreign key tersimulasi.
        if (! Schema::hasTable('pju_perbaikan')) {
            Schema::create('pju_perbaikan', function ($table) {
                $table->id();
                $table->timestamps();
            });
        }
    }

    private function perbaikanId(): int
    {
        return DB::table('pju_perbaikan')->insertGetId(['created_at' => now(), 'updated_at' => now()]);
    }

    private function layanan(): FotoPerbaikanService
    {
        return new FotoPerbaikanService(new ImageManager(new ImagickDriver));
    }

    /**
     * Segmen APP1 EXIF berisi GPSLatitude dan GPSLatitudeRef, dalam format TIFF little-endian.
     * ImageMagick tidak menulis tag GPS lewat setImageProperty, jadi segmen ini disisipkan langsung.
     */
    private function segmenExifGps(): string
    {
        $tiff = 'II'.pack('v', 42).pack('V', 8);

        $gpsOffset = 8 + 2 + 12 + 4;
        $tiff .= pack('v', 1)
            .pack('v', 0x8825).pack('v', 4).pack('V', 1).pack('V', $gpsOffset)
            .pack('V', 0);

        $latOffset = $gpsOffset + 2 + 12 * 2 + 4;
        $tiff .= pack('v', 2)
            .pack('v', 0x0001).pack('v', 2).pack('V', 2)."S\0\0\0"
            .pack('v', 0x0002).pack('v', 5).pack('V', 3).pack('V', $latOffset)
            .pack('V', 0);

        foreach ([[1, 1], [2, 1], [3, 1]] as [$n, $d]) {
            $tiff .= pack('V', $n).pack('V', $d);
        }

        $app1 = "Exif\0\0".$tiff;

        return "\xFF\xE1".pack('n', strlen($app1) + 2).$app1;
    }

    /**
     * Buat JPEG sintetis yang membawa EXIF GPS, untuk menguji penghapusannya.
     */
    private function fotoJpegDenganGps(int $lebar = 3000, int $tinggi = 2000): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'foto').'.jpg';

        $gambar = new \Imagick;
        $gambar->newImage($lebar, $tinggi, new \ImagickPixel('steelblue'));
        $gambar->setImageFormat('jpeg');
        $isi = $gambar->getImageBlob();
        $gambar->clear();

        // Sisipkan segmen EXIF setelah marker SOI (FFD8).
        file_put_contents($path, substr($isi, 0, 2).$this->segmenExifGps().substr($isi, 2));

        return new UploadedFile($path, 'tiang.jpg', 'image/jpeg', null, true);
    }

    /**
     * Pastikan kontrol: file sumber benar-benar membawa GPS sebelum diuji.
     */
    private function gpsTerbaca(string $isi): bool
    {
        $path = tempnam(sys_get_temp_dir(), 'exif').'.jpg';
        file_put_contents($path, $isi);
        $data = @exif_read_data($path);

        return is_array($data) && isset($data['GPSLatitude']);
    }

    public function test_foto_jpeg_dikompres_menjadi_webp_dan_disimpan_di_disk_privat(): void
    {
        $foto = $this->layanan()->simpan(
            $this->fotoJpegDenganGps(),
            $this->perbaikanId(),
            'sebelum_perbaikan',
            User::factory()->create()->id,
        );

        $this->assertSame('image/webp', $foto->mime_type);
        $this->assertStringStartsWith('pju/perbaikan/', $foto->path);
        $this->assertStringEndsWith('.webp', $foto->path);
        Storage::disk('local')->assertExists($foto->path);
        $this->assertLessThanOrEqual(FotoPerbaikanService::SISI_MAKSIMAL_PX, max($foto->lebar_px, $foto->tinggi_px));
        $this->assertSame(1600, $foto->lebar_px);
        $this->assertSame(1067, $foto->tinggi_px);
    }

    public function test_exif_gps_dihapus_dari_hasil_kompresi(): void
    {
        $sumber = $this->fotoJpegDenganGps();

        // Kontrol: sumber harus membawa GPS, jika tidak tes ini tidak membuktikan apa-apa.
        $this->assertTrue($this->gpsTerbaca(file_get_contents($sumber->getRealPath())));

        $foto = $this->layanan()->simpan($sumber, $this->perbaikanId(), 'sebelum_perbaikan', null);

        $this->assertFalse($this->gpsTerbaca(Storage::disk('local')->get($foto->path)));
    }

    public function test_foto_heic_dikompres_menjadi_webp(): void
    {
        $path = tempnam(sys_get_temp_dir(), 'heic').'.heic';
        $gambar = new \Imagick;
        $gambar->newImage(3000, 2000, new \ImagickPixel('teal'));
        $gambar->setImageFormat('heic');
        $gambar->writeImage($path);
        $gambar->clear();

        $berkas = new UploadedFile($path, 'foto.heic', 'image/heic', null, true);
        $foto = $this->layanan()->simpan($berkas, $this->perbaikanId(), 'sesudah_perbaikan', null);

        $this->assertSame('image/webp', $foto->mime_type);
        $this->assertSame(1600, $foto->lebar_px);
        Storage::disk('local')->assertExists($foto->path);
    }

    public function test_format_tidak_didukung_ditolak(): void
    {
        $path = tempnam(sys_get_temp_dir(), 'teks');
        file_put_contents($path, 'bukan gambar');
        $berkas = new UploadedFile($path, 'foto.jpg', 'image/jpeg', null, true);

        $this->expectException(\RuntimeException::class);
        $this->layanan()->simpan($berkas, $this->perbaikanId(), 'sebelum_perbaikan', null);
    }

    public function test_foto_identik_untuk_perbaikan_yang_sama_dipakai_ulang(): void
    {
        $perbaikan = $this->perbaikanId();
        $berkas = $this->fotoJpegDenganGps(800, 600);

        $pertama = $this->layanan()->simpan($berkas, $perbaikan, 'sebelum_perbaikan', null);
        $kedua = $this->layanan()->simpan($berkas, $perbaikan, 'sebelum_perbaikan', null);

        $this->assertSame($pertama->id, $kedua->id);
        $this->assertSame(1, PjuFoto::count());
    }

    public function test_hapus_menghapus_file_setelah_transaksi_berhasil(): void
    {
        $foto = $this->layanan()->simpan($this->fotoJpegDenganGps(800, 600), $this->perbaikanId(), 'sesudah_perbaikan', null);
        Storage::disk('local')->assertExists($foto->path);

        $this->layanan()->hapus($foto);

        Storage::disk('local')->assertMissing($foto->path);
        $this->assertDatabaseMissing('pju_foto', ['id' => $foto->id]);
    }

    public function test_foto_melebihi_batas_ukuran_ditolak(): void
    {
        $path = tempnam(sys_get_temp_dir(), 'besar');
        file_put_contents($path, str_repeat('a', FotoPerbaikanService::UKURAN_MAKSIMAL_KB * 1024 + 1));
        $berkas = new UploadedFile($path, 'besar.jpg', 'image/jpeg', null, true);

        $this->expectException(\RuntimeException::class);
        $this->expectExceptionMessage('melebihi batas');
        $this->layanan()->simpan($berkas, $this->perbaikanId(), 'sebelum_perbaikan', null);
    }

    public function test_hapus_membersihkan_direktori_bulan_dan_tahun_yang_kosong(): void
    {
        $foto = $this->layanan()->simpan($this->fotoJpegDenganGps(800, 600), $this->perbaikanId(), 'sesudah_perbaikan', null);
        $direktori = dirname($foto->path);

        $this->layanan()->hapus($foto);

        Storage::disk('local')->assertMissing($foto->path);
        Storage::disk('local')->assertMissing($direktori);
        Storage::disk('local')->assertExists(FotoPerbaikanService::DIREKTORI);
    }

    public function test_foto_hanya_bisa_dilihat_pengguna_berizin(): void
    {
        $foto = $this->layanan()->simpan($this->fotoJpegDenganGps(800, 600), $this->perbaikanId(), 'sesudah_perbaikan', null);
        $url = '/pju/foto/'.$foto->id;

        $this->actingAs(User::factory()->create())->get($url)->assertForbidden();

        $petugas = User::factory()->create();
        $izin = Permission::firstOrCreate(['name' => 'read pju/foto', 'guard_name' => 'web']);
        $peran = Role::firstOrCreate(['name' => 'petugas pju', 'guard_name' => 'web']);
        $peran->givePermissionTo($izin);
        $petugas->assignRole($peran);

        $this->actingAs($petugas)->get($url)
            ->assertOk()
            ->assertHeader('Cache-Control', 'max-age=86400, private');
    }

    public function test_perintah_prune_menghapus_foto_lebih_dari_tiga_tahun(): void
    {
        $perbaikan = $this->perbaikanId();
        $lama = $this->layanan()->simpan($this->fotoJpegDenganGps(800, 600), $perbaikan, 'sebelum_perbaikan', null);
        $baru = $this->layanan()->simpan($this->fotoJpegDenganGps(640, 480), $perbaikan, 'sesudah_perbaikan', null);

        PjuFoto::whereKey($lama->id)->update(['created_at' => now()->subYears(3)->subDay()]);

        $this->artisan('pju:prune-foto')->assertSuccessful();

        Storage::disk('local')->assertMissing($lama->path);
        Storage::disk('local')->assertExists($baru->path);
        $this->assertDatabaseMissing('pju_foto', ['id' => $lama->id]);
        $this->assertDatabaseHas('pju_foto', ['id' => $baru->id]);
    }
}
