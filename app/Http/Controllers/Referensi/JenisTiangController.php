<?php

namespace App\Http\Controllers\Referensi;

use App\Http\Controllers\Controller;
use App\Http\Requests\Referensi\RefJenisTiangRequest;
use App\Models\RefJenisTiang;
use Inertia\Inertia;

class JenisTiangController extends Controller
{
    public function index()
    {
        $this->authorize('read referensi/jenis-tiang');

        return Inertia::render('referensi/jenis-tiang', [
            'daftarJenisTiang' => RefJenisTiang::orderBy('id')->get(['id', 'kode', 'nama']),
            'can' => [
                'create' => auth()->user()->can('create referensi/jenis-tiang'),
                'update' => auth()->user()->can('update referensi/jenis-tiang'),
                'delete' => auth()->user()->can('delete referensi/jenis-tiang'),
            ],
        ]);
    }

    public function store(RefJenisTiangRequest $request)
    {
        $this->authorize('create referensi/jenis-tiang');

        RefJenisTiang::create($request->validated());

        return redirect()->route('referensi.jenis-tiang.index')->with('success', 'Data jenis tiang berhasil ditambahkan.');
    }

    public function update(RefJenisTiangRequest $request, RefJenisTiang $item)
    {
        $this->authorize('update referensi/jenis-tiang');

        $item->update($request->validated());

        return redirect()->route('referensi.jenis-tiang.index')->with('success', 'Data jenis tiang berhasil diperbarui.');
    }

    public function destroy(RefJenisTiang $item)
    {
        $this->authorize('delete referensi/jenis-tiang');

        $item->delete();

        return redirect()->route('referensi.jenis-tiang.index')->with('success', 'Data jenis tiang berhasil dihapus.');
    }
}
