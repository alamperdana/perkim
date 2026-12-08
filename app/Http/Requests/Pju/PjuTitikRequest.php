<?php

namespace App\Http\Requests\Pju;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PjuTitikRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'kode_pju' => ['required', 'string', 'max:50', Rule::unique('pju_titik', 'kode_pju')->ignore($this->route('lpju')?->id)],
            'kategori' => ['required', Rule::in(['jalan', 'pemukiman'])],
            'sumber_daya' => ['required', Rule::in(['pln', 'solar_cell', 'hybrid'])],
            'panel_id' => ['nullable', 'exists:pju_panel,id'],
            'wilayah_id' => ['nullable', 'exists:peta_wilayah,id'],
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
            'nama_jalan' => ['nullable', 'string', 'max:255'],
            'jenis_jalan_id' => ['nullable', 'exists:ref_jenis_jalan,id'],
            'jenis_tiang_id' => ['nullable', 'exists:ref_jenis_tiang,id'],
            'tinggi_tiang_m' => ['nullable', 'numeric', 'between:0,99.9'],
            'jenis_lengan' => ['nullable', Rule::in(['single', 'double', 'triple', 'sorot'])],
            'jenis_lampu_id' => ['nullable', 'exists:ref_jenis_lampu,id'],
            'jumlah_mata_lampu' => ['required', 'integer', 'min:1', 'max:32767'],
            'daya_watt' => ['nullable', 'integer', 'min:0', 'max:32767'],
            'tahun_pasang' => ['nullable', 'integer', 'digits:4'],
            'masa_garansi_bulan' => ['nullable', 'integer', 'min:0', 'max:32767'],
            'status_lampu_id' => ['nullable', 'exists:ref_status_lampu,id'],
            'kondisi_fisik_id' => ['nullable', 'exists:ref_kondisi,id'],
            'is_aktif' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'kode_pju.required' => 'Kode PJU wajib diisi.',
            'kode_pju.unique' => 'Kode PJU sudah digunakan.',
            'kategori.required' => 'Kategori wajib dipilih.',
            'sumber_daya.required' => 'Sumber daya wajib dipilih.',
            'lat.required' => 'Latitude wajib diisi.',
            'lng.required' => 'Longitude wajib diisi.',
            'jumlah_mata_lampu.required' => 'Jumlah mata lampu wajib diisi.',
        ];
    }
}
