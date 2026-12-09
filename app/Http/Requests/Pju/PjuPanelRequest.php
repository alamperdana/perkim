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
            'id_pelanggan_pln' => ['required', 'string', 'max:50'],
            'nomor_meter' => ['required', 'string', 'max:50'],
            'daya_va' => ['required', 'integer', 'min:0', 'max:4294967295'],
            'jenis_tarif' => ['required', Rule::in(['meterisasi', 'abodemen', 'non_pln'])],
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
            'wilayah_id' => ['required', 'exists:peta_wilayah,id'],
            'nama_panel' => ['required', 'string', 'max:255'],
            'alamat_lokasi' => ['required', 'string', 'max:255'],
            'rt' => ['required', 'digits_between:1,3'],
            'rw' => ['required', 'digits_between:1,3'],
            'status_panel' => ['required', Rule::in(['normal', 'gangguan', 'rusak'])],
            'is_aktif' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'kode_panel.required' => 'Kode panel wajib diisi.',
            'kode_panel.unique' => 'Kode panel sudah digunakan.',
            'nama_panel.required' => 'Nama panel wajib diisi.',
            'id_pelanggan_pln.required' => 'ID pelanggan PLN wajib diisi.',
            'nomor_meter.required' => 'Nomor meter wajib diisi.',
            'daya_va.required' => 'Daya (VA) wajib diisi.',
            'daya_va.integer' => 'Daya (VA) harus berupa angka.',
            'wilayah_id.required' => 'Wilayah wajib dipilih dari peta.',
            'alamat_lokasi.required' => 'Alamat lokasi wajib diisi.',
            'rt.required' => 'RT wajib diisi.',
            'rt.digits_between' => 'RT maksimal 3 digit angka.',
            'rw.required' => 'RW wajib diisi.',
            'rw.digits_between' => 'RW maksimal 3 digit angka.',
            'jenis_tarif.required' => 'Jenis tarif wajib dipilih.',
            'status_panel.required' => 'Status panel wajib dipilih.',
            'lat.required' => 'Latitude wajib diisi.',
            'lng.required' => 'Longitude wajib diisi.',
        ];
    }
}
