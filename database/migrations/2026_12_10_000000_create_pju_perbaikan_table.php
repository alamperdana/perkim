<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Riwayat perbaikan dan penggantian komponen PJU, sesuai PJU.md bagian C.
     *
     * Perubahan lampu atau tiang tanpa kerusakan awal tetap dicatat di sini. Karena itu pengaduan_id
     * dan pemeriksaan_id dibuat nullable. Tabel pju_pengaduan dan pju_pemeriksaan belum ada, sehingga
     * foreign key untuk keduanya ditambahkan saat tabel tersebut dibuat.
     *
     * Enum disimpan sebagai varchar, daftar nilainya dijaga oleh aplikasi (PjuPerbaikan::JENIS_TINDAKAN, dst).
     */
    public function up(): void
    {
        Schema::create('pju_perbaikan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pju_id')->nullable()->constrained('pju_titik')->restrictOnDelete();
            $table->foreignId('panel_id')->nullable()->constrained('pju_panel')->restrictOnDelete();
            $table->unsignedBigInteger('pengaduan_id')->nullable()->index();
            $table->unsignedBigInteger('pemeriksaan_id')->nullable()->index();
            $table->dateTime('tanggal_perbaikan');
            $table->foreignId('teknisi_id')->constrained('users')->restrictOnDelete();
            $table->string('jenis_tindakan', 40);
            $table->string('komponen_diganti', 255)->nullable();
            $table->unsignedSmallInteger('jumlah_unit')->default(1);
            $table->string('sumber_stok', 30);
            $table->decimal('estimasi_biaya', 12, 2)->nullable();
            $table->text('catatan_teknis')->nullable();
            $table->string('status_pasca_perbaikan', 30);
            $table->timestamps();

            $table->index(['pju_id', 'tanggal_perbaikan']);
            $table->index(['panel_id', 'tanggal_perbaikan']);
        });

        // Foto perbaikan kini punya induk. Hapus perbaikan tidak boleh menghapus riwayat foto diam-diam.
        Schema::table('pju_foto', function (Blueprint $table) {
            $table->foreign('perbaikan_id')->references('id')->on('pju_perbaikan')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('pju_foto', function (Blueprint $table) {
            $table->dropForeign(['perbaikan_id']);
        });

        Schema::dropIfExists('pju_perbaikan');
    }
};
