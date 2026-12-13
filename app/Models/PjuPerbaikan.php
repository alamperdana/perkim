<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PjuPerbaikan extends Model
{
    protected $table = 'pju_perbaikan';

    public const JENIS_TINDAKAN = [
        'ganti_lampu',
        'ganti_driver_ballast',
        'perbaikan_kabel',
        'perbaikan_panel_mcb',
        'ganti_baterai_solar',
        'perbaikan_tiang',
        'lainnya',
    ];

    public const SUMBER_STOK = [
        'gudang_dinas',
        'klaim_garansi',
        'pengadaan_langsung',
    ];

    public const STATUS_PASCA_PERBAIKAN = [
        'menyala_normal',
        'butuh_tindakan_lanjutan',
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'pju_id',
        'panel_id',
        'pengaduan_id',
        'pemeriksaan_id',
        'tanggal_perbaikan',
        'teknisi_id',
        'jenis_tindakan',
        'komponen_diganti',
        'jumlah_unit',
        'sumber_stok',
        'estimasi_biaya',
        'catatan_teknis',
        'status_pasca_perbaikan',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_perbaikan' => 'datetime',
            'jumlah_unit' => 'integer',
            'estimasi_biaya' => 'decimal:2',
        ];
    }

    public function titik(): BelongsTo
    {
        return $this->belongsTo(PjuTitik::class, 'pju_id');
    }

    public function panel(): BelongsTo
    {
        return $this->belongsTo(PjuPanel::class, 'panel_id');
    }

    public function teknisi(): BelongsTo
    {
        return $this->belongsTo(User::class, 'teknisi_id');
    }

    public function foto(): HasMany
    {
        return $this->hasMany(PjuFoto::class, 'perbaikan_id');
    }
}
