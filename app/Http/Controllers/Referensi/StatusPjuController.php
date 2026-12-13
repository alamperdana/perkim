<?php

namespace App\Http\Controllers\Referensi;

use App\Http\Controllers\Controller;
use App\Http\Requests\Referensi\RefStatusLampuRequest;
use App\Models\RefStatusLampu;
use Inertia\Inertia;

class StatusPjuController extends Controller
{
    public function index()
    {
        $this->authorize('read referensi/status-pju');

        return Inertia::render('referensi/status-pju', [
            'daftarStatus' => RefStatusLampu::orderBy('id')->get(['id', 'kode', 'nama', 'warna_marker_hex']),
            'can' => [
                'create' => auth()->user()->can('create referensi/status-pju'),
                'update' => auth()->user()->can('update referensi/status-pju'),
                'delete' => auth()->user()->can('delete referensi/status-pju'),
            ],
        ]);
    }

    public function store(RefStatusLampuRequest $request)
    {
        $this->authorize('create referensi/status-pju');

        RefStatusLampu::create($request->validated());

        return redirect()->route('referensi.status-pju.index')->with('success', 'Data status PJU berhasil ditambahkan.');
    }

    public function update(RefStatusLampuRequest $request, RefStatusLampu $item)
    {
        $this->authorize('update referensi/status-pju');

        $item->update($request->validated());

        return redirect()->route('referensi.status-pju.index')->with('success', 'Data status PJU berhasil diperbarui.');
    }

    public function destroy(RefStatusLampu $item)
    {
        $this->authorize('delete referensi/status-pju');

        $item->delete();

        return redirect()->route('referensi.status-pju.index')->with('success', 'Data status PJU berhasil dihapus.');
    }
}
