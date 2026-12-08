<?php

namespace App\Http\Controllers\Pju;

use App\Http\Controllers\Controller;
use App\Models\PjuFoto;
use App\Services\Pju\FotoPerbaikanService;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class FotoPerbaikanController extends Controller
{
    /**
     * Sajikan foto perbaikan dari disk privat. Hanya pengguna dengan izin yang dapat melihat.
     */
    public function tampilkan(PjuFoto $pjuFoto): Response
    {
        $this->authorize('read pju/foto');

        return Storage::disk(FotoPerbaikanService::DISK)->response(
            $pjuFoto->path,
            null,
            ['Cache-Control' => 'private, max-age=86400'],
        );
    }
}
