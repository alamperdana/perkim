<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PjuFoto extends Model
{
    protected $table = 'pju_foto';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'perbaikan_id',
        'titik_id',
        'panel_id',
        'path',
        'kategori_foto',
        'hash_sha256',
        'ukuran_bytes',
        'lebar_px',
        'tinggi_px',
        'mime_type',
        'diupload_oleh',
    ];

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'diupload_oleh');
    }
}
