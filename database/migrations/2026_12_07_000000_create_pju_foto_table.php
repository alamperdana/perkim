<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Foto hanya disimpan untuk bukti perbaikan, tidak untuk inspeksi.
     * Foto tidak ditampilkan publik dan disimpan di disk privat (local).
     * EXIF (termasuk GPS) dihapus saat kompresi, sehingga tidak ada kolom exif_lat/exif_lng.
     *
     * Foreign key ke pju_perbaikan ditambahkan saat tabel pju_perbaikan dibuat.
     */
    public function up(): void
    {
        Schema::create('pju_foto', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('perbaikan_id')->index();
            $table->string('path', 255)->unique();
            $table->enum('kategori_foto', ['sebelum_perbaikan', 'sesudah_perbaikan']);
            $table->char('hash_sha256', 64)->index();
            $table->unsignedInteger('ukuran_bytes');
            $table->unsignedSmallInteger('lebar_px');
            $table->unsignedSmallInteger('tinggi_px');
            $table->string('mime_type', 30);
            $table->foreignId('diupload_oleh')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['perbaikan_id', 'kategori_foto']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pju_foto');
    }
};
