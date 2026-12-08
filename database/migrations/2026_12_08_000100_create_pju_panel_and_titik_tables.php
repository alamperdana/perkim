<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Panel kelistrikan (box panel / APP PLN) dan titik tiang PJU, sesuai PJU.md.
     */
    public function up(): void
    {
        Schema::create('pju_panel', function (Blueprint $table) {
            $table->id();
            $table->string('kode_panel')->unique();
            $table->string('id_pelanggan_pln')->nullable()->index();
            $table->string('nomor_meter')->nullable();
            $table->unsignedInteger('daya_va')->nullable();
            $table->enum('jenis_tarif', ['meterisasi', 'abodemen', 'non_pln']);
            $table->decimal('lat', 10, 7);
            $table->decimal('lng', 10, 7);
            $table->foreignId('wilayah_id')->nullable()->constrained('peta_wilayah')->nullOnDelete();
            $table->string('alamat_lokasi')->nullable();
            $table->enum('status_panel', ['normal', 'gangguan', 'rusak'])->default('normal');
            $table->boolean('is_aktif')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('pju_titik', function (Blueprint $table) {
            $table->id();
            $table->string('kode_pju')->unique();
            $table->enum('kategori', ['jalan', 'pemukiman']);
            $table->foreignId('panel_id')->nullable()->constrained('pju_panel')->nullOnDelete();
            $table->enum('sumber_daya', ['pln', 'solar_cell', 'hybrid']);
            $table->decimal('lat', 10, 7);
            $table->decimal('lng', 10, 7);
            $table->jsonb('geometry')->nullable();
            $table->foreignId('wilayah_id')->nullable()->constrained('peta_wilayah')->nullOnDelete();
            $table->string('nama_jalan')->nullable();
            $table->foreignId('jenis_jalan_id')->nullable()->constrained('ref_jenis_jalan')->nullOnDelete();
            $table->foreignId('jenis_tiang_id')->nullable()->constrained('ref_jenis_tiang')->nullOnDelete();
            $table->decimal('tinggi_tiang_m', 4, 1)->nullable();
            $table->enum('jenis_lengan', ['single', 'double', 'triple', 'sorot'])->nullable();
            $table->foreignId('jenis_lampu_id')->nullable()->constrained('ref_jenis_lampu')->nullOnDelete();
            $table->unsignedSmallInteger('jumlah_mata_lampu')->default(1);
            $table->unsignedSmallInteger('daya_watt')->nullable();
            $table->unsignedSmallInteger('tahun_pasang')->nullable();
            $table->unsignedSmallInteger('masa_garansi_bulan')->nullable();
            $table->foreignId('status_lampu_id')->nullable()->constrained('ref_status_lampu')->nullOnDelete();
            $table->foreignId('kondisi_fisik_id')->nullable()->constrained('ref_kondisi')->nullOnDelete();
            $table->timestamp('pemeriksaan_terakhir_at')->nullable();
            $table->timestamp('perbaikan_terakhir_at')->nullable();
            $table->boolean('is_aktif')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['wilayah_id', 'kategori', 'status_lampu_id']);
            $table->index('panel_id');
            $table->index(['lat', 'lng']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pju_titik');
        Schema::dropIfExists('pju_panel');
    }
};
