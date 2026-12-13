<?php

namespace App\Http\Controllers\Referensi;

use App\Http\Controllers\Controller;
use App\Http\Requests\Referensi\RefJenisLampuRequest;
use App\Models\RefJenisLampu;
use Inertia\Inertia;

class JenisLampuController extends Controller
{
    public function index()
    {
        $this->authorize('read referensi/jenis-lampu');

        return Inertia::render('referensi/jenis-lampu', [
            'daftarJenisLampu' => RefJenisLampu::orderBy('id')->get(['id', 'kode', 'nama', 'watt_default', 'umur_teknis_jam']),
            'can' => [
                'create' => auth()->user()->can('create referensi/jenis-lampu'),
                'update' => auth()->user()->can('update referensi/jenis-lampu'),
                'delete' => auth()->user()->can('delete referensi/jenis-lampu'),
            ],
        ]);
    }

    public function store(RefJenisLampuRequest $request)
    {
        $this->authorize('create referensi/jenis-lampu');

        RefJenisLampu::create($request->validated());

        return redirect()->route('referensi.jenis-lampu.index')->with('success', 'Data jenis lampu berhasil ditambahkan.');
    }

    public function update(RefJenisLampuRequest $request, RefJenisLampu $item)
    {
        $this->authorize('update referensi/jenis-lampu');

        $item->update($request->validated());

        return redirect()->route('referensi.jenis-lampu.index')->with('success', 'Data jenis lampu berhasil diperbarui.');
    }

    public function destroy(RefJenisLampu $item)
    {
        $this->authorize('delete referensi/jenis-lampu');

        $item->delete();

        return redirect()->route('referensi.jenis-lampu.index')->with('success', 'Data jenis lampu berhasil dihapus.');
    }
}
