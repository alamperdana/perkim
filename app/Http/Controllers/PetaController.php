<?php

namespace App\Http\Controllers;

use App\Models\PetaWilayah;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Throwable;

class PetaController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('peta/index');
    }

    public function data(): JsonResponse
    {
        $fitur = PetaWilayah::query()
            ->orderBy('level')
            ->orderBy('nama')
            ->get()
            ->map(fn (PetaWilayah $w) => [
                'type' => 'Feature',
                'properties' => [
                    'id' => $w->id,
                    'level' => $w->level,
                    'NAMOBJ' => $w->nama,
                    'KDCPUM' => $w->kode_kecamatan,
                    'KDEPUM' => $w->kode_kelurahan,
                    'WADMKC' => $w->nama_kecamatan,
                    'WADMKK' => $w->nama_kabkota,
                    'lat' => $w->lat,
                    'lng' => $w->lng,
                ],
                'geometry' => $w->geometry,
            ])
            ->values();

        return response()->json($fitur);
    }

    // Mencari nama jalan di Kota Jambi lewat Overpass (OpenStreetMap). Hasil di-cache agar
    // pencarian yang sama tidak membebani layanan publik.
    public function cariJalan(Request $request): JsonResponse
    {
        // Hanya huruf, angka, spasi, titik, tanda hubung, dan apostrof. Karakter lain bisa merusak kueri Overpass.
        $request->validate([
            'q' => ['required', 'string', 'min:3', 'max:100', 'regex:/^[\pL\pN .\'-]+$/u'],
        ]);

        $kata = trim(preg_replace('/\s+/', ' ', $request->string('q')->toString()));
        // Kunci cache di-hash agar panjangnya tetap pendek dan tidak bisa membesar tak terkendali.
        $kunci = 'peta.cari-jalan.' . sha1(mb_strtolower($kata));

        try {
            $hasil = Cache::remember($kunci, now()->addHour(), function () use ($kata) {
                // Spasi di antara kata boleh tidak ada, supaya "wali songo" cocok dengan "Walisongo" di OSM.
                $pola = implode('[ ]*', array_map(
                    fn (string $kata) => str_replace('.', '\.', $kata),
                    explode(' ', $kata),
                ));
                // Bounding box Kota Jambi (selatan, barat, utara, timur), sama dengan batas data peta.
                // Total waktu tunggu (timeout + retry) harus di bawah max_execution_time PHP untuk request web (30 detik).
                $kueri = '[out:json][timeout:10];'
                    . 'way["highway"]["name"~"' . $pola . '",i](-1.75,103.5,-1.5,103.75);'
                    . 'out tags geom 30;';

                $respons = Http::withHeaders([
                    'User-Agent' => config('app.name', 'PERKIM') . ' peta-wilayah/1.0',
                    'Accept' => 'application/json',
                ])->connectTimeout(5)->timeout(12)->retry(1, 300, throw: false)->asForm()->post('https://overpass-api.de/api/interpreter', ['data' => $kueri]);

                if (! $respons->successful()) {
                    throw new RuntimeException('Overpass HTTP ' . $respons->status());
                }

                // Satu jalan bisa terdiri dari banyak segmen (way). Semua segmen dikelompokkan per nama.
                return collect($respons->json('elements', []))
                    ->filter(fn (array $e) => ! empty($e['geometry']) && ! empty($e['tags']['name']))
                    ->groupBy(fn (array $e) => $e['tags']['name'])
                    ->map(fn ($segmen, string $nama) => [
                        'nama' => $nama,
                        'jenis' => $segmen->first()['tags']['highway'] ?? null,
                        'segmen' => $segmen->map(fn (array $e) => collect($e['geometry'])
                            ->map(fn (array $t) => [(float) $t['lon'], (float) $t['lat']])
                            ->values()
                            ->all()
                        )->values()->all(),
                    ])
                    ->values()
                    ->all();
            });
        } catch (Throwable $e) {
            // Kegagalan layanan luar tidak boleh membuat halaman error. Pengguna diberi pesan untuk mencoba lagi.
            report($e);

            return response()->json(['message' => 'Pencarian jalan sedang tidak tersedia. Coba lagi beberapa saat.'], 503);
        }

        return response()->json($hasil);
    }

    // Mengambil geometri jalan (LineString) dari Nominatim lewat backend, supaya browser tidak memanggil langsung.
    // Hasil di-cache. Kegagalan mengembalikan 503 dan peta tetap menampilkan titik dari Photon.
    public function garisJalan(Request $request): JsonResponse
    {
        $request->validate([
            'osm_id' => ['required', 'string', 'regex:/^[WNR][0-9]{1,15}$/'],
        ]);

        $osmId = $request->string('osm_id')->toString();

        try {
            $geometri = Cache::remember('peta.garis-jalan.' . $osmId, now()->addDay(), function () use ($osmId) {
                $respons = Http::withHeaders([
                    'User-Agent' => config('app.name', 'PERKIM') . ' peta-wilayah/1.0',
                    'Accept' => 'application/json',
                ])->connectTimeout(5)->timeout(10)->retry(1, 300, throw: false)->get('https://nominatim.openstreetmap.org/lookup', [
                    'osm_ids' => $osmId,
                    'format' => 'jsonv2',
                    'polygon_geojson' => 1,
                ]);

                if (! $respons->successful()) {
                    throw new RuntimeException('Nominatim HTTP ' . $respons->status());
                }

                $geojson = $respons->json('0.geojson');
                if (! is_array($geojson) || ! in_array($geojson['type'] ?? null, ['LineString', 'MultiLineString'], true)) {
                    return null;
                }

                return $geojson;
            });
        } catch (Throwable $e) {
            report($e);

            return response()->json(['message' => 'Garis jalan sedang tidak tersedia.'], 503);
        }

        return response()->json($geometri);
    }
}
