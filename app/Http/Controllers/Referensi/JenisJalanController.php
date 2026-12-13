<?php

namespace App\Http\Controllers\Referensi;

use App\Http\Controllers\Controller;
use App\Http\Requests\Referensi\RefJenisJalanRequest;
use App\Models\RefJenisJalan;
use Inertia\Inertia;

class JenisJalanController extends Controller
{
    public function index()
    {
        $this->authorize('read referensi/jenis-jalan');

        return Inertia::render('referensi/jenis-jalan', [
            'daftarJenisJalan' => RefJenisJalan::orderBy('id')->get(['id', 'kode', 'nama']),
            'can' => [
                'create' => auth()->user()->can('create referensi/jenis-jalan'),
                'update' => auth()->user()->can('update referensi/jenis-jalan'),
                'delete' => auth()->user()->can('delete referensi/jenis-jalan'),
            ],
        ]);
    }

    public function store(RefJenisJalanRequest $request)
    {
        $this->authorize('create referensi/jenis-jalan');

        RefJenisJalan::create($request->validated());

        return redirect()->route('referensi.jenis-jalan.index')->with('success', 'Data jenis jalan berhasil ditambahkan.');
    }

    public function update(RefJenisJalanRequest $request, RefJenisJalan $item)
    {
        $this->authorize('update referensi/jenis-jalan');

        $item->update($request->validated());

        return redirect()->route('referensi.jenis-jalan.index')->with('success', 'Data jenis jalan berhasil diperbarui.');
    }

    public function destroy(RefJenisJalan $item)
    {
        $this->authorize('delete referensi/jenis-jalan');

        $item->delete();

        return redirect()->route('referensi.jenis-jalan.index')->with('success', 'Data jenis jalan berhasil dihapus.');
    }
}
