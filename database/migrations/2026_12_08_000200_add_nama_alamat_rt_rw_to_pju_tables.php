<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Nama panel dan nama PJU, alamat lokasi, serta RT dan RW untuk panel dan titik PJU.
     * RT dan RW disimpan sebagai string agar angka awal nol (misalnya 001) tidak hilang.
     */
    public function up(): void
    {
        Schema::table('pju_panel', function (Blueprint $table) {
            $table->string('nama_panel')->nullable()->after('kode_panel');
            $table->string('rt', 3)->nullable()->after('alamat_lokasi');
            $table->string('rw', 3)->nullable()->after('rt');
        });

        Schema::table('pju_titik', function (Blueprint $table) {
            $table->string('nama_pju')->nullable()->after('kode_pju');
            $table->string('alamat_lokasi')->nullable()->after('nama_jalan');
            $table->string('rt', 3)->nullable()->after('alamat_lokasi');
            $table->string('rw', 3)->nullable()->after('rt');
        });
    }

    public function down(): void
    {
        Schema::table('pju_titik', function (Blueprint $table) {
            $table->dropColumn(['nama_pju', 'alamat_lokasi', 'rt', 'rw']);
        });

        Schema::table('pju_panel', function (Blueprint $table) {
            $table->dropColumn(['nama_panel', 'rt', 'rw']);
        });
    }
};
