<?php

namespace App\Models;

use App\Traits\LogsActivity;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class PjuTitik extends Model
{
    use HasFactory, LogsActivity, SoftDeletes;

    protected $table = 'pju_titik';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'geometry' => 'array',
            'lat' => 'float',
            'lng' => 'float',
            'tinggi_tiang_m' => 'float',
            'is_aktif' => 'boolean',
            'pemeriksaan_terakhir_at' => 'datetime',
            'perbaikan_terakhir_at' => 'datetime',
        ];
    }

    public function panel()
    {
        return $this->belongsTo(PjuPanel::class, 'panel_id');
    }

    public function wilayah()
    {
        return $this->belongsTo(PetaWilayah::class, 'wilayah_id');
    }

    public function jenisJalan()
    {
        return $this->belongsTo(RefJenisJalan::class, 'jenis_jalan_id');
    }

    public function jenisTiang()
    {
        return $this->belongsTo(RefJenisTiang::class, 'jenis_tiang_id');
    }

    public function jenisLampu()
    {
        return $this->belongsTo(RefJenisLampu::class, 'jenis_lampu_id');
    }

    public function statusLampu()
    {
        return $this->belongsTo(RefStatusLampu::class, 'status_lampu_id');
    }

    public function kondisiFisik()
    {
        return $this->belongsTo(RefKondisi::class, 'kondisi_fisik_id');
    }
}
