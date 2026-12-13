<?php

namespace App\Http\Controllers\Pju;

use App\Http\Controllers\Controller;
use App\Http\Requests\Pju\FotoAsetRequest;
use App\Http\Requests\Pju\PjuTitikRequest;
use App\Models\PetaWilayah;
use App\Models\PjuPanel;
use App\Models\PjuTitik;
use App\Models\RefJenisJalan;
use App\Models\RefJenisLampu;
use App\Models\RefJenisTiang;
use App\Models\RefKondisi;
use App\Models\RefStatusLampu;
use App\Services\Pju\FotoPerbaikanService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PjuTitikController extends Controller
{
    public function index(Request $request)
    {
        $this->authorize('read lpju');

        $daftarLpju = PjuTitik::with(['wilayah:id,nama', 'statusLampu:id,nama', 'kondisiFisik:id,nama'])
            ->orderBy('id')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (PjuTitik $titik) => array_merge($this->dataForm($titik), [
                'wilayah_nama' => $titik->wilayah?->nama ?? '-',
                'status_lampu_nama' => $titik->statusLampu?->nama ?? '-',
                'kondisi_fisik_nama' => $titik->kondisiFisik?->nama ?? '-',
            ]));

        return Inertia::render('pju/lpju', [
            'daftarLpju' => $daftarLpju,
            'referensi' => $this->referensi(),
            'can' => [
                'create' => auth()->user()->can('create lpju'),
                'update' => auth()->user()->can('update lpju'),
                'delete' => auth()->user()->can('delete lpju'),
            ],
        ]);
    }

    public function store(PjuTitikRequest $request, FotoAsetRequest $fotoRequest, FotoPerbaikanService $foto)
    {
        $this->authorize('create lpju');

        $titik = new PjuTitik;
        $titik->fill($this->dataTersimpan($request));
        $titik->save();

        $foto->simpanAset($fotoRequest->file('foto', []), 'aset_lampu', $titik->id, null, auth()->id());

        return redirect()->route('lpju.index')->with('success', 'Data LPJU berhasil ditambahkan.');
    }

    public function update(PjuTitikRequest $request, PjuTitik $lpju)
    {
        $this->authorize('update lpju');

        $lpju->fill($this->dataTersimpan($request));
        $lpju->save();

        return redirect()->route('lpju.index')->with('success', 'Data LPJU berhasil diperbarui.');
    }

    public function destroy(PjuTitik $lpju)
    {
        $this->authorize('delete lpju');

        $lpju->delete();

        return redirect()->route('lpju.index')->with('success', 'Data LPJU berhasil dihapus.');
    }

    private function dataTersimpan(PjuTitikRequest $request): array
    {
        $data = $request->validated();
        $data['is_aktif'] = $request->boolean('is_aktif', true);

        return $data;
    }

    private function dataForm(PjuTitik $titik): array
    {
        return $titik->only([
            'id', 'kode_pju', 'nama_pju', 'kategori', 'sumber_daya', 'panel_id', 'wilayah_id', 'nama_jalan',
            'alamat_lokasi', 'rt', 'rw',
            'lat', 'lng', 'jenis_jalan_id', 'jenis_tiang_id', 'tinggi_tiang_m', 'jenis_lengan',
            'jenis_lampu_id', 'jumlah_mata_lampu', 'daya_watt', 'tahun_pasang', 'masa_garansi_bulan',
            'status_lampu_id', 'kondisi_fisik_id', 'is_aktif',
        ]);
    }

    private function referensi(): array
    {
        $opsi = fn ($query, string $kolomLabel) => $query
            ->orderBy($kolomLabel)
            ->get(['id', $kolomLabel])
            ->map(fn ($item) => ['id' => $item->id, 'nama' => $item->{$kolomLabel}])
            ->values();

        return [
            'panel' => PjuPanel::query()
                ->orderBy('kode_panel')
                ->get(['id', 'kode_panel', 'nama_panel'])
                ->map(fn ($panel) => ['id' => $panel->id, 'nama' => $panel->kode_panel, 'nama_panel' => $panel->nama_panel])
                ->values(),
            'wilayah' => $opsi(PetaWilayah::query(), 'nama'),
            'jenisJalan' => $opsi(RefJenisJalan::query(), 'nama'),
            'jenisTiang' => $opsi(RefJenisTiang::query(), 'nama'),
            'jenisLampu' => $opsi(RefJenisLampu::query(), 'nama'),
            'statusLampu' => $opsi(RefStatusLampu::query(), 'nama'),
            'kondisiFisik' => $opsi(RefKondisi::query(), 'nama'),
        ];
    }
}
