<?php

namespace App\Http\Controllers\Pju;

use App\Http\Controllers\Controller;
use App\Http\Requests\Pju\PjuPerbaikanRequest;
use App\Models\PjuPerbaikan;
use App\Models\PjuTitik;
use App\Services\Pju\FotoPerbaikanService;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class PjuPerbaikanController extends Controller
{
    public function index()
    {
        $this->authorize('read perbaikan');

        $daftarPerbaikan = PjuPerbaikan::with(['titik:id,kode_pju,nama_pju', 'teknisi:id,name'])
            ->withCount('foto')
            ->orderByDesc('tanggal_perbaikan')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (PjuPerbaikan $perbaikan) => [
                'id' => $perbaikan->id,
                'pju_id' => $perbaikan->pju_id,
                'kode_pju' => $perbaikan->titik?->kode_pju ?? '-',
                'nama_pju' => $perbaikan->titik?->nama_pju ?? '-',
                'tanggal_perbaikan' => $perbaikan->tanggal_perbaikan->format('Y-m-d\TH:i'),
                'tanggal_perbaikan_tampil' => $perbaikan->tanggal_perbaikan->translatedFormat('d M Y H:i'),
                'jenis_tindakan' => $perbaikan->jenis_tindakan,
                'komponen_diganti' => $perbaikan->komponen_diganti,
                'jumlah_unit' => $perbaikan->jumlah_unit,
                'sumber_stok' => $perbaikan->sumber_stok,
                'estimasi_biaya' => $perbaikan->estimasi_biaya,
                'catatan_teknis' => $perbaikan->catatan_teknis,
                'status_pasca_perbaikan' => $perbaikan->status_pasca_perbaikan,
                'teknisi_nama' => $perbaikan->teknisi?->name ?? '-',
                'jumlah_foto' => $perbaikan->foto_count,
            ]);

        return Inertia::render('pju/perbaikan', [
            'daftarPerbaikan' => $daftarPerbaikan,
            'referensi' => [
                'titik' => PjuTitik::query()
                    ->orderBy('kode_pju')
                    ->get(['id', 'kode_pju', 'nama_pju'])
                    ->map(fn (PjuTitik $titik) => ['id' => $titik->id, 'nama' => $titik->kode_pju.' - '.($titik->nama_pju ?? '-')])
                    ->values(),
                'jenisTindakan' => PjuPerbaikan::JENIS_TINDAKAN,
                'sumberStok' => PjuPerbaikan::SUMBER_STOK,
                'statusPasca' => PjuPerbaikan::STATUS_PASCA_PERBAIKAN,
            ],
            'can' => [
                'create' => auth()->user()->can('create perbaikan'),
                'update' => auth()->user()->can('update perbaikan'),
                'delete' => auth()->user()->can('delete perbaikan'),
            ],
        ]);
    }

    public function store(PjuPerbaikanRequest $request, FotoPerbaikanService $foto)
    {
        $this->authorize('create perbaikan');

        DB::transaction(function () use ($request, $foto) {
            $perbaikan = PjuPerbaikan::create($this->dataTersimpan($request));

            $foto->simpanPerbaikan($request->file('foto_sebelum', []), 'sebelum_perbaikan', $perbaikan->id, auth()->id());
            $foto->simpanPerbaikan($request->file('foto_sesudah', []), 'sesudah_perbaikan', $perbaikan->id, auth()->id());
        });

        return redirect()->route('perbaikan.index')->with('success', 'Data perbaikan berhasil ditambahkan.');
    }

    public function update(PjuPerbaikanRequest $request, PjuPerbaikan $perbaikan, FotoPerbaikanService $foto)
    {
        $this->authorize('update perbaikan');

        DB::transaction(function () use ($request, $perbaikan, $foto) {
            $perbaikan->update($this->dataTersimpan($request));

            $foto->simpanPerbaikan($request->file('foto_sebelum', []), 'sebelum_perbaikan', $perbaikan->id, auth()->id());
            $foto->simpanPerbaikan($request->file('foto_sesudah', []), 'sesudah_perbaikan', $perbaikan->id, auth()->id());
        });

        return redirect()->route('perbaikan.index')->with('success', 'Data perbaikan berhasil diperbarui.');
    }

    public function destroy(PjuPerbaikan $perbaikan)
    {
        $this->authorize('delete perbaikan');

        $perbaikan->delete();

        return redirect()->route('perbaikan.index')->with('success', 'Data perbaikan berhasil dihapus.');
    }

    private function dataTersimpan(PjuPerbaikanRequest $request): array
    {
        $data = $request->safe()->except(['foto_sebelum', 'foto_sesudah']);
        $data['teknisi_id'] = auth()->id();

        return $data;
    }
}
