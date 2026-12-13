<?php

namespace App\Http\Requests\Pju;

use App\Models\PjuPerbaikan;
use App\Services\Pju\FotoPerbaikanService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PjuPerbaikanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'pju_id' => ['required', 'exists:pju_titik,id'],
            'tanggal_perbaikan' => ['required', 'date'],
            'jenis_tindakan' => ['required', Rule::in(PjuPerbaikan::JENIS_TINDAKAN)],
            'komponen_diganti' => ['nullable', 'string', 'max:255'],
            'jumlah_unit' => ['required', 'integer', 'min:1', 'max:32767'],
            'sumber_stok' => ['required', Rule::in(PjuPerbaikan::SUMBER_STOK)],
            'estimasi_biaya' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99'],
            'catatan_teknis' => ['nullable', 'string'],
            'status_pasca_perbaikan' => ['required', Rule::in(PjuPerbaikan::STATUS_PASCA_PERBAIKAN)],
            'foto_sebelum' => ['nullable', 'array', 'max:5'],
            'foto_sebelum.*' => ['file', 'mimetypes:'.implode(',', FotoPerbaikanService::MIME_DITERIMA), 'max:'.FotoPerbaikanService::UKURAN_MAKSIMAL_KB],
            'foto_sesudah' => ['nullable', 'array', 'max:5'],
            'foto_sesudah.*' => ['file', 'mimetypes:'.implode(',', FotoPerbaikanService::MIME_DITERIMA), 'max:'.FotoPerbaikanService::UKURAN_MAKSIMAL_KB],
        ];
    }

    public function messages(): array
    {
        return [
            'pju_id.required' => 'PJU wajib dipilih.',
            'tanggal_perbaikan.required' => 'Tanggal perbaikan wajib diisi.',
            'jenis_tindakan.required' => 'Jenis tindakan wajib dipilih.',
            'jumlah_unit.required' => 'Jumlah unit wajib diisi.',
            'sumber_stok.required' => 'Sumber stok wajib dipilih.',
            'status_pasca_perbaikan.required' => 'Status pasca perbaikan wajib dipilih.',
            'foto_sebelum.max' => 'Maksimal 5 foto sebelum perbaikan.',
            'foto_sesudah.max' => 'Maksimal 5 foto sesudah perbaikan.',
            'foto_sebelum.*.mimetypes' => 'Format foto tidak didukung.',
            'foto_sesudah.*.mimetypes' => 'Format foto tidak didukung.',
            'foto_sebelum.*.max' => 'Ukuran foto maksimal 15 MB.',
            'foto_sesudah.*.max' => 'Ukuran foto maksimal 15 MB.',
        ];
    }
}
