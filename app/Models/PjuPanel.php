<?php

namespace App\Models;

use App\Traits\LogsActivity;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class PjuPanel extends Model
{
    use HasFactory, LogsActivity, SoftDeletes;

    protected $table = 'pju_panel';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'lat' => 'float',
            'lng' => 'float',
            'is_aktif' => 'boolean',
        ];
    }

    public function wilayah()
    {
        return $this->belongsTo(PetaWilayah::class, 'wilayah_id');
    }

    /**
     * Titik tiang PJU yang disuplai panel ini.
     */
    public function titik()
    {
        return $this->hasMany(PjuTitik::class, 'panel_id');
    }
}
