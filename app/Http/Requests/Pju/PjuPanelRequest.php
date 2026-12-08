<?php

namespace App\Http\Requests\Pju;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PjuPanelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'kode_panel' => ['required', 'string', 'max:50', Rule::unique('pju_panel', 'kode_panel')->ignore($this->route('panel')?->id)],
            'id_pelanggan_pln' => ['nullable', 'string', 'max:50'],
            'nomor_meter' => ['nullable', 'string', 'max:50'],
            'daya_va' => ['nullable', 'integer', 'min:0', 'max:4294967295'],
            'jenis_tarif' => ['required', Rule::in(['meterisasi', 'abodemen', 'non_pln'])],
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
            'wilayah_id' => ['nullable', 'exists:peta_wilayah,id'],
            'alamat_lokasi' => ['nullable', 'string', 'max:255'],
            'status_panel' => ['required', Rule::in(['normal', 'gangguan', 'rusak'])],
            'is_aktif' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'kode_panel.required' => 'Kode panel wajib diisi.',
            'kode_panel.unique' => 'Kode panel sudah digunakan.',
            'jenis_tarif.required' => 'Jenis tarif wajib dipilih.',
            'status_panel.required' => 'Status panel wajib dipilih.',
            'lat.required' => 'Latitude wajib diisi.',
            'lng.required' => 'Longitude wajib diisi.',
        ];
    }
}
