<?php

namespace App\Http\Requests\Pju;

use App\Services\Pju\FotoPerbaikanService;
use Illuminate\Foundation\Http\FormRequest;

class FotoAsetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'foto' => ['nullable', 'array', 'max:5'],
            'foto.*' => ['file', 'mimetypes:'.implode(',', FotoPerbaikanService::MIME_DITERIMA), 'max:'.FotoPerbaikanService::UKURAN_MAKSIMAL_KB],
        ];
    }

    public function messages(): array
    {
        return [
            'foto.max' => 'Maksimal 5 foto per data.',
            'foto.*.mimetypes' => 'Format foto tidak didukung.',
            'foto.*.max' => 'Ukuran foto maksimal 15 MB.',
        ];
    }
}
