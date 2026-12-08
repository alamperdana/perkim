<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tabel referensi (master data) untuk modul PJU.
     */
    public function up(): void
    {
        Schema::create('ref_jenis_lampu', function (Blueprint $table) {
            $table->id();
            $table->string('kode', 30)->unique();
            $table->string('nama', 100);
            $table->unsignedSmallInteger('watt_default')->nullable();
            $table->unsignedInteger('umur_teknis_jam')->nullable();
            $table->timestamps();
        });

        Schema::create('ref_jenis_tiang', function (Blueprint $table) {
            $table->id();
            $table->string('kode', 30)->unique();
            $table->string('nama', 100);
            $table->timestamps();
        });

        Schema::create('ref_status_lampu', function (Blueprint $table) {
            $table->id();
            $table->string('kode', 30)->unique();
            $table->string('nama', 100);
            $table->string('warna_marker_hex', 7)->nullable();
            $table->timestamps();
        });

        Schema::create('ref_kondisi', function (Blueprint $table) {
            $table->id();
            $table->string('kode', 30)->unique();
            $table->string('nama', 100);
            $table->timestamps();
        });

        Schema::create('ref_jenis_jalan', function (Blueprint $table) {
            $table->id();
            $table->string('kode', 30)->unique();
            $table->string('nama', 100);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ref_jenis_jalan');
        Schema::dropIfExists('ref_kondisi');
        Schema::dropIfExists('ref_status_lampu');
        Schema::dropIfExists('ref_jenis_tiang');
        Schema::dropIfExists('ref_jenis_lampu');
    }
};
