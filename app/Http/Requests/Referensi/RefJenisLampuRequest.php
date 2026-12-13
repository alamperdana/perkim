<?php

namespace App\Http\Requests\Referensi;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RefJenisLampuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'kode' => ['required', 'string', 'max:30', 'alpha_dash', Rule::unique('ref_jenis_lampu', 'kode')->ignore($this->route('item')?->id)],
            'nama' => ['required', 'string', 'max:100'],
            'watt_default' => ['nullable', 'integer', 'min:0', 'max:65535'],
            'umur_teknis_jam' => ['nullable', 'integer', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'kode.required' => 'Kode wajib diisi.',
            'kode.alpha_dash' => 'Kode hanya boleh berisi huruf, angka, strip, dan garis bawah.',
            'kode.unique' => 'Kode sudah digunakan.',
            'nama.required' => 'Nama wajib diisi.',
            'watt_default.integer' => 'Watt harus berupa angka.',
            'umur_teknis_jam.integer' => 'Umur teknis harus berupa angka.',
        ];
    }
}
