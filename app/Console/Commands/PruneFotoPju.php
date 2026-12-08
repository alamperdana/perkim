<?php

namespace App\Console\Commands;

use App\Models\PjuFoto;
use App\Services\Pju\FotoPerbaikanService;
use Illuminate\Console\Command;

class PruneFotoPju extends Command
{
    /**
     * Masa simpan foto perbaikan dalam tahun.
     */
    public const MASA_SIMPAN_TAHUN = 3;

    protected $signature = 'pju:prune-foto {--chunk=500 : Jumlah foto yang diproses per putaran}';

    protected $description = 'Hapus foto perbaikan PJU yang sudah melewati masa simpan 3 tahun.';

    public function handle(FotoPerbaikanService $layanan): int
    {
        $batas = now()->subYears(self::MASA_SIMPAN_TAHUN);
        $terhapus = 0;

        PjuFoto::query()
            ->where('created_at', '<', $batas)
            ->orderBy('id')
            ->chunkById((int) $this->option('chunk'), function ($daftar) use ($layanan, &$terhapus) {
                foreach ($daftar as $foto) {
                    $layanan->hapus($foto);
                    $terhapus++;
                }
            }, 'id');

        $this->info("Foto yang dihapus: {$terhapus} (dibuat sebelum {$batas->toDateString()}).");

        return self::SUCCESS;
    }
}
