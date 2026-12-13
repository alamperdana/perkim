<?php

namespace App\Http\Requests\Referensi;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RefStatusLampuRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'kode' => ['required', 'string', 'max:30', 'alpha_dash', Rule::unique('ref_status_lampu', 'kode')->ignore($this->route('item')?->id)],
            'nama' => ['required', 'string', 'max:100'],
            'warna_marker_hex' => ['nullable', 'string', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ];
    }

    public function messages(): array
    {
        return [
            'kode.required' => 'Kode wajib diisi.',
            'kode.alpha_dash' => 'Kode hanya boleh berisi huruf, angka, strip, dan garis bawah.',
            'kode.unique' => 'Kode sudah digunakan.',
            'nama.required' => 'Nama wajib diisi.',
            'warna_marker_hex.regex' => 'Warna harus berformat heksadesimal, contoh #16a34a.',
        ];
    }
}
