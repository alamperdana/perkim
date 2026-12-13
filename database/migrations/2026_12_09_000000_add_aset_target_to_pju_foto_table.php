<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Foto aset (tiang, lampu, panel) saat penambahan LPJU dan panel.
     * perbaikan_id dibuat nullable. kategori_foto memakai varchar dengan daftar nilai yang dijaga aplikasi.
     */
    public function up(): void
    {
        // Enum Laravel di PostgreSQL disimpan sebagai varchar dengan check constraint. Constraint lama dihapus.
        DB::statement('ALTER TABLE pju_foto DROP CONSTRAINT IF EXISTS pju_foto_kategori_foto_check');

        Schema::table('pju_foto', function (Blueprint $table) {
            $table->unsignedBigInteger('perbaikan_id')->nullable()->change();
            $table->string('kategori_foto', 30)->change();
            $table->unsignedBigInteger('titik_id')->nullable()->after('perbaikan_id')->index();
            $table->unsignedBigInteger('panel_id')->nullable()->after('titik_id')->index();
        });
    }

    public function down(): void
    {
        Schema::table('pju_foto', function (Blueprint $table) {
            $table->dropIndex(['titik_id']);
            $table->dropIndex(['panel_id']);
            $table->dropColumn(['titik_id', 'panel_id']);
        });
    }
};
