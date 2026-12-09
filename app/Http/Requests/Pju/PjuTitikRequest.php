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
            'panel_id' => ['required', 'exists:pju_panel,id'],
            'wilayah_id' => ['required', 'exists:peta_wilayah,id'],
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
            'nama_pju' => ['required', 'string', 'max:255'],
            'nama_jalan' => ['required', 'string', 'max:255'],
            'alamat_lokasi' => ['required', 'string', 'max:255'],
            'rt' => ['required', 'digits_between:1,3'],
            'rw' => ['required', 'digits_between:1,3'],
            'jenis_jalan_id' => ['required', 'exists:ref_jenis_jalan,id'],
            'jenis_tiang_id' => ['required', 'exists:ref_jenis_tiang,id'],
            'tinggi_tiang_m' => ['required', 'numeric', 'between:0,99.9'],
            'jenis_lengan' => ['required', Rule::in(['single', 'double', 'triple', 'sorot'])],
            'jenis_lampu_id' => ['required', 'exists:ref_jenis_lampu,id'],
            'jumlah_mata_lampu' => ['required', 'integer', 'min:1', 'max:32767'],
            'daya_watt' => ['required', 'integer', 'min:0', 'max:32767'],
            'tahun_pasang' => ['required', 'integer', 'digits:4'],
            'masa_garansi_bulan' => ['required', 'integer', 'min:0', 'max:32767'],
            'status_lampu_id' => ['required', 'exists:ref_status_lampu,id'],
            'kondisi_fisik_id' => ['required', 'exists:ref_kondisi,id'],
            'is_aktif' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'kode_pju.required' => 'Kode PJU wajib diisi.',
            'kode_pju.unique' => 'Kode PJU sudah digunakan.',
            'nama_pju.required' => 'Nama PJU wajib diisi.',
            'nama_jalan.required' => 'Nama jalan wajib diisi.',
            'kategori.required' => 'Kategori wajib dipilih.',
            'sumber_daya.required' => 'Sumber daya wajib dipilih.',
            'panel_id.required' => 'Panel wajib dipilih.',
            'wilayah_id.required' => 'Wilayah wajib dipilih dari peta.',
            'lat.required' => 'Latitude wajib diisi.',
            'lng.required' => 'Longitude wajib diisi.',
            'alamat_lokasi.required' => 'Alamat lokasi wajib diisi.',
            'rt.required' => 'RT wajib diisi.',
            'rt.digits_between' => 'RT maksimal 3 digit angka.',
            'rw.required' => 'RW wajib diisi.',
            'rw.digits_between' => 'RW maksimal 3 digit angka.',
            'jenis_jalan_id.required' => 'Jenis jalan wajib dipilih.',
            'jenis_tiang_id.required' => 'Jenis tiang wajib dipilih.',
            'tinggi_tiang_m.required' => 'Tinggi tiang wajib diisi.',
            'jenis_lengan.required' => 'Jenis lengan wajib dipilih.',
            'jenis_lampu_id.required' => 'Jenis lampu wajib dipilih.',
            'jumlah_mata_lampu.required' => 'Jumlah mata lampu wajib diisi.',
            'daya_watt.required' => 'Daya (watt) wajib diisi.',
            'tahun_pasang.required' => 'Tahun pasang wajib diisi.',
            'tahun_pasang.digits' => 'Tahun pasang harus 4 digit.',
            'masa_garansi_bulan.required' => 'Masa garansi wajib diisi.',
            'status_lampu_id.required' => 'Status lampu wajib dipilih.',
            'kondisi_fisik_id.required' => 'Kondisi fisik wajib dipilih.',
        ];
    }
}
