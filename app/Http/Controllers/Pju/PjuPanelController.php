<?php

namespace App\Http\Controllers\Pju;

use App\Http\Controllers\Controller;
use App\Http\Requests\Pju\FotoAsetRequest;
use App\Http\Requests\Pju\PjuPanelRequest;
use App\Models\PetaWilayah;
use App\Models\PjuPanel;
use App\Services\Pju\FotoPerbaikanService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PjuPanelController extends Controller
{
    public function index(Request $request)
    {
        $this->authorize('read panel');

        $daftarPanel = PjuPanel::with(['wilayah:id,nama'])
            ->withCount('titik')
            ->orderBy('id')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (PjuPanel $panel) => array_merge($this->dataForm($panel), [
                'wilayah_nama' => $panel->wilayah?->nama ?? '-',
                'jumlah_titik' => $panel->titik_count,
            ]));

        return Inertia::render('pju/panel', [
            'daftarPanel' => $daftarPanel,
            'referensi' => [
                'wilayah' => PetaWilayah::orderBy('nama')->get(['id', 'nama'])
                    ->map(fn ($item) => ['id' => $item->id, 'nama' => $item->nama])
                    ->values(),
            ],
            'can' => [
                'create' => auth()->user()->can('create panel'),
                'update' => auth()->user()->can('update panel'),
                'delete' => auth()->user()->can('delete panel'),
            ],
        ]);
    }

    public function store(PjuPanelRequest $request, FotoAsetRequest $fotoRequest, FotoPerbaikanService $foto)
    {
        $this->authorize('create panel');

        $panel = new PjuPanel;
        $panel->fill($this->dataTersimpan($request));
        $panel->save();

        $foto->simpanAset($fotoRequest->file('foto', []), 'aset_panel', null, $panel->id, auth()->id());

        return redirect()->route('panel.index')->with('success', 'Data panel berhasil ditambahkan.');
    }

    public function update(PjuPanelRequest $request, PjuPanel $panel)
    {
        $this->authorize('update panel');

        $panel->fill($this->dataTersimpan($request));
        $panel->save();

        return redirect()->route('panel.index')->with('success', 'Data panel berhasil diperbarui.');
    }

    public function destroy(PjuPanel $panel)
    {
        $this->authorize('delete panel');

        $panel->delete();

        return redirect()->route('panel.index')->with('success', 'Data panel berhasil dihapus.');
    }

    private function dataTersimpan(PjuPanelRequest $request): array
    {
        $data = $request->validated();
        $data['is_aktif'] = $request->boolean('is_aktif', true);

        return $data;
    }

    private function dataForm(PjuPanel $panel): array
    {
        return $panel->only([
            'id', 'kode_panel', 'nama_panel', 'id_pelanggan_pln', 'nomor_meter', 'daya_va', 'jenis_tarif',
            'lat', 'lng', 'wilayah_id', 'alamat_lokasi', 'rt', 'rw', 'status_panel', 'is_aktif',
        ]);
    }
}
