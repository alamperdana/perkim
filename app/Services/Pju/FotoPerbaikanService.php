<?php

namespace App\Services\Pju;

use App\Models\PjuFoto;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Intervention\Image\Encoders\WebpEncoder;
use Intervention\Image\Exceptions\ImageDecoderException;
use Intervention\Image\ImageManager;
use RuntimeException;

class FotoPerbaikanService
{
    /**
     * Disk privat. Foto perbaikan tidak pernah disajikan lewat URL publik.
     */
    public const DISK = 'local';

    public const DIREKTORI = 'pju/perbaikan';

    /**
     * Sisi terpanjang setelah diubah ukurannya. Cukup untuk membaca kondisi tiang dan lampu.
     */
    public const SISI_MAKSIMAL_PX = 1600;

    /**
     * Kualitas WebP. Dipilih agar detail tetap terbaca dengan ukuran file kecil.
     */
    public const KUALITAS_WEBP = 80;

    /**
     * Batas upload awal sebelum kompresi, 15 MB (HEIC dan foto HDR bisa besar).
     */
    public const UKURAN_MAKSIMAL_KB = 15360;

    /**
     * Tipe file yang diterima, diuji dari isi file.
     */
    public const MIME_DITERIMA = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/heic',
        'image/heif',
        'image/avif',
    ];

    public function __construct(private ImageManager $manager) {}

    /**
     * Kompres, simpan, dan catat satu foto perbaikan.
     */
    public function simpan(UploadedFile $berkas, ?int $perbaikanId, string $kategori, ?int $uploaderId, ?int $titikId = null, ?int $panelId = null): PjuFoto
    {
        $isi = file_get_contents($berkas->getRealPath());

        if ($isi === false) {
            throw new RuntimeException('Berkas foto tidak dapat dibaca.');
        }

        if (strlen($isi) > self::UKURAN_MAKSIMAL_KB * 1024) {
            throw new RuntimeException('Ukuran foto melebihi batas '.self::UKURAN_MAKSIMAL_KB.' KB.');
        }

        $mime = finfo_buffer(finfo_open(FILEINFO_MIME_TYPE), $isi) ?: '';

        if (! in_array($mime, self::MIME_DITERIMA, true)) {
            throw new RuntimeException('Format foto tidak didukung.');
        }

        $hash = hash('sha256', $isi);

        // Foto identik yang sudah pernah diunggah untuk perbaikan yang sama dipakai ulang.
        $ada = PjuFoto::query()
            ->where('perbaikan_id', $perbaikanId)
            ->where('titik_id', $titikId)
            ->where('panel_id', $panelId)
            ->where('hash_sha256', $hash)
            ->first();

        if ($ada) {
            return $ada;
        }

        try {
            // Decode lalu encode ulang membuang EXIF termasuk GPS. Orientasi diterapkan lebih dulu.
            $gambar = $this->manager->decode($isi)->orient()->scaleDown(self::SISI_MAKSIMAL_PX, self::SISI_MAKSIMAL_PX);
            $hasil = $gambar->encode(new WebpEncoder(quality: self::KUALITAS_WEBP, strip: true));
        } catch (ImageDecoderException $e) {
            throw new RuntimeException('Foto tidak dapat diproses.', 0, $e);
        }

        $path = sprintf(
            '%s/%d/%s/%s.webp',
            self::DIREKTORI,
            now()->year,
            now()->format('m'),
            (string) str()->uuid(),
        );

        Storage::disk(self::DISK)->put($path, $hasil->toString());

        try {
            return DB::transaction(function () use ($perbaikanId, $titikId, $panelId, $path, $kategori, $hash, $hasil, $gambar, $uploaderId) {
                return PjuFoto::create([
                    'perbaikan_id' => $perbaikanId,
                    'titik_id' => $titikId,
                    'panel_id' => $panelId,
                    'path' => $path,
                    'kategori_foto' => $kategori,
                    'hash_sha256' => $hash,
                    'ukuran_bytes' => strlen($hasil->toString()),
                    'lebar_px' => $gambar->width(),
                    'tinggi_px' => $gambar->height(),
                    'mime_type' => $hasil->mimetype(),
                    'diupload_oleh' => $uploaderId,
                ]);
            });
        } catch (\Throwable $th) {
            // Jika database gagal, file yang baru ditulis tidak boleh tertinggal.
            Storage::disk(self::DISK)->delete($path);

            throw $th;
        }
    }

    /**
     * Simpan foto sebelum atau sesudah perbaikan untuk satu riwayat perbaikan.
     *
     * @param  UploadedFile[]  $berkas
     */
    public function simpanPerbaikan(array $berkas, string $kategori, int $perbaikanId, ?int $uploaderId): void
    {
        foreach ($berkas as $file) {
            $this->simpan($file, $perbaikanId, $kategori, $uploaderId);
        }
    }

    /**
     * Simpan foto aset (tiang atau panel) saat data PJU ditambahkan. Kategori mengikuti jenis aset.
     *
     * @param  UploadedFile[]  $berkas
     */
    public function simpanAset(array $berkas, string $kategori, ?int $titikId, ?int $panelId, ?int $uploaderId): void
    {
        foreach ($berkas as $file) {
            $this->simpan($file, null, $kategori, $uploaderId, $titikId, $panelId);
        }
    }

    /**
     * Hapus file fisik setelah transaksi database berhasil.
     */
    public function hapus(PjuFoto $foto): void
    {
        $path = $foto->path;

        DB::afterCommit(function () use ($path) {
            Storage::disk(self::DISK)->delete($path);
            $this->bersihkanDirektoriKosong(dirname($path));
        });

        $foto->delete();
    }

    /**
     * Hapus direktori {bulan} lalu {tahun} jika sudah kosong. Berhenti di DIREKTORI.
     */
    private function bersihkanDirektoriKosong(string $dir): void
    {
        $disk = Storage::disk(self::DISK);

        while ($dir !== self::DIREKTORI && str_starts_with($dir, self::DIREKTORI.'/')) {
            if ($disk->files($dir) !== [] || $disk->directories($dir) !== []) {
                return;
            }

            $disk->deleteDirectory($dir);
            $dir = dirname($dir);
        }
    }
}
