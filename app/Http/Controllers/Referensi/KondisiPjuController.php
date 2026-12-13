<?php

namespace App\Http\Controllers\Referensi;

use App\Http\Controllers\Controller;
use App\Http\Requests\Referensi\RefKondisiRequest;
use App\Models\RefKondisi;
use Inertia\Inertia;

class KondisiPjuController extends Controller
{
    public function index()
    {
        $this->authorize('read referensi/kondisi-pju');

        return Inertia::render('referensi/kondisi-pju', [
            'daftarKondisi' => RefKondisi::orderBy('id')->get(['id', 'kode', 'nama']),
            'can' => [
                'create' => auth()->user()->can('create referensi/kondisi-pju'),
                'update' => auth()->user()->can('update referensi/kondisi-pju'),
                'delete' => auth()->user()->can('delete referensi/kondisi-pju'),
            ],
        ]);
    }

    public function store(RefKondisiRequest $request)
    {
        $this->authorize('create referensi/kondisi-pju');

        RefKondisi::create($request->validated());

        return redirect()->route('referensi.kondisi-pju.index')->with('success', 'Data kondisi PJU berhasil ditambahkan.');
    }

    public function update(RefKondisiRequest $request, RefKondisi $item)
    {
        $this->authorize('update referensi/kondisi-pju');

        $item->update($request->validated());

        return redirect()->route('referensi.kondisi-pju.index')->with('success', 'Data kondisi PJU berhasil diperbarui.');
    }

    public function destroy(RefKondisi $item)
    {
        $this->authorize('delete referensi/kondisi-pju');

        $item->delete();

        return redirect()->route('referensi.kondisi-pju.index')->with('success', 'Data kondisi PJU berhasil dihapus.');
    }
}
