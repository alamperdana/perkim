import { useEffect, useRef, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import type { PageProps } from '@/types';
import { Building, LocateFixed, Maximize, Minimize, Minus, Plus } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { BASEMAPS, BasemapId, DEFAULT_BASEMAP, buatLayerBasemap } from '@/lib/map-basemaps';
import { ThemeProvider } from '@/context/theme-provider';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { Header } from '@/components/layout/header';
import { LayerPeta, PanelPeta, SEMUA_WILAYAH } from '@/components/peta/panel-peta';

type Level = 'kabkota' | 'kecamatan' | 'kelurahan';

interface PetaProperties {
    level: Level;
    NAMOBJ: string;
    KDCPUM: string | null;
    KDEPUM: string | null;
    WADMKC: string | null;
    WADMKK: string;
    lat: number;
    lng: number;
}

interface PetaFeature {
    type: 'Feature';
    properties: PetaProperties;
    geometry: GeoJSON.Geometry;
}

interface DataPeta {
    kabkota: PetaFeature[];
    kecamatan: PetaFeature[];
    kelurahan: PetaFeature[];
}

const KOSONG: DataPeta = { kabkota: [], kecamatan: [], kelurahan: [] };

function kelompokkan(fitur: PetaFeature[]): DataPeta {
    const hasil: DataPeta = { kabkota: [], kecamatan: [], kelurahan: [] };
    for (const f of fitur) {
        hasil[f.properties.level].push(f);
    }
    return hasil;
}

// Palet warna untuk membedakan kecamatan atau kelurahan. Warna diberikan berdasarkan nomor urut.
// Warna yang sama bisa muncul lagi di kecamatan lain, karena hanya satu kecamatan tampil per waktu.
const PALET_KECAMATAN = [
    '#2563eb',
    '#dc2626',
    '#16a34a',
    '#ca8a04',
    '#9333ea',
    '#0891b2',
    '#ea580c',
    '#db2777',
    '#4f46e5',
    '#65a30d',
    '#0d9488',
    '#be123c',
];

function warnaUnit(urutan: number): string {
    return PALET_KECAMATAN[urutan % PALET_KECAMATAN.length];
}

// Pencarian GPS berhenti saat akurasi sudah sampai batas ini (meter), atau setelah batas waktu.
const AKURASI_CUKUP = 5;
const BATAS_WAKTU_LOKASI = 15000;
// Di atas nilai ini, posisi dianggap kurang akurat dan pengguna diberi catatan.
const AKURASI_RENDAH = 100;
// Zoom saat peta berpindah ke lokasi perangkat. Dibatasi oleh zoom maksimum basemap aktif.
const ZOOM_LOKASI = 18;

export default function PetaIndex() {
    const { appName, logoUrl, auth } = usePage<PageProps>().props;
    const sudahLogin = Boolean(auth?.user);
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const tileLayerRef = useRef<L.TileLayer | null>(null);
    const layerRef = useRef<L.LayerGroup | null>(null);
    // Wrapper ini berisi peta dan panel filter, sehingga keduanya ikut masuk layar penuh.
    const kontainerRef = useRef<HTMLDivElement>(null);
    const [layarPenuh, setLayarPenuh] = useState(false);
    // Titik dan radius akurasi GPS perangkat. Dibuat saat tombol Lokasi saya diklik.
    const penandaLokasiRef = useRef<L.LayerGroup | null>(null);
    const [mencariLokasi, setMencariLokasi] = useState(false);
    const [pesanLokasi, setPesanLokasi] = useState<string | null>(null);
    // Akurasi GPS terakhir dalam meter. Null berarti belum ada posisi yang diterima.
    const [akurasiGps, setAkurasiGps] = useState<number | null>(null);
    const pantauLokasiRef = useRef<number | null>(null);
    const batasWaktuLokasiRef = useRef<number | null>(null);

    const [data, setData] = useState<DataPeta>(KOSONG);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [basemap, setBasemap] = useState<BasemapId>(DEFAULT_BASEMAP);
    // Panel kiri default-nya tertutup saat pertama kali dibuka.
    const [panelTerbuka, setPanelTerbuka] = useState(false);
    const [kabkota, setKabkota] = useState<string>('');
    const [kecamatan, setKecamatan] = useState<string>('');
    const [kelurahan, setKelurahan] = useState<string>('');
    // Transparansi isi poligon, 0 (transparan) sampai 1 (penuh). Diatur dari slider di panel filter.
    const [opasitas, setOpasitas] = useState<number>(0.25);
    // Dibaca oleh handler hover dan style saat peta digambar, tanpa menggambar ulang saat slider digeser.
    const opasitasRef = useRef<number>(opasitas);

    // Data hanya berisi Kota Jambi, jadi kab/kota pertama langsung dipilih.
    useEffect(() => {
        if (!kabkota && data.kabkota.length > 0) {
            setKabkota(data.kabkota[0].properties.NAMOBJ);
        }
    }, [data, kabkota]);

    const muatData = () => {
        setLoading(true);
        setError(null);
        fetch(route('peta.data'), { headers: { Accept: 'application/json' } })
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json() as Promise<PetaFeature[]>;
            })
            .then((fitur) => setData(kelompokkan(fitur)))
            .catch(() => setError('Data peta gagal dimuat. Periksa koneksi, lalu coba lagi.'))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        muatData();
    }, []);

    useEffect(() => {
        const sinkron = () => {
            const aktif = document.fullscreenElement === kontainerRef.current;
            setLayarPenuh(aktif);
            // Ukuran kontainer berubah saat masuk atau keluar layar penuh.
            mapInstanceRef.current?.invalidateSize();
        };
        document.addEventListener('fullscreenchange', sinkron);
        return () => document.removeEventListener('fullscreenchange', sinkron);
    }, []);

    const togglePetaLayarPenuh = () => {
        const kontainer = kontainerRef.current;
        if (!kontainer) return;
        if (document.fullscreenElement) {
            void document.exitFullscreen();
        } else {
            void kontainer.requestFullscreen();
        }
    };

    // Menghentikan pemantauan GPS yang sedang berjalan, termasuk batas waktunya.
    const hentikanPantauLokasi = () => {
        if (pantauLokasiRef.current !== null) {
            navigator.geolocation.clearWatch(pantauLokasiRef.current);
            pantauLokasiRef.current = null;
        }
        if (batasWaktuLokasiRef.current !== null) {
            window.clearTimeout(batasWaktuLokasiRef.current);
            batasWaktuLokasiRef.current = null;
        }
    };

    // Memindahkan peta ke posisi GPS perangkat. Perlu izin lokasi dan konteks aman (HTTPS atau localhost).
    // Browser terus memperbarui posisi, jadi akurasi bisa membaik. Pemantauan berhenti saat akurasi
    // sudah cukup baik atau setelah batas waktu.
    const lokasiSaya = () => {
        const map = mapInstanceRef.current;
        if (!map) return;
        if (!navigator.geolocation) {
            setPesanLokasi('Perangkat ini tidak mendukung GPS.');
            return;
        }
        hentikanPantauLokasi();
        setMencariLokasi(true);
        setPesanLokasi(null);
        setAkurasiGps(null);
        let posisiPertama = true;

        pantauLokasiRef.current = navigator.geolocation.watchPosition(
            (posisi) => {
                const titik: L.LatLngExpression = [posisi.coords.latitude, posisi.coords.longitude];
                const akurasi = posisi.coords.accuracy;
                penandaLokasiRef.current?.remove();
                // Radius lingkaran sama dengan akurasi dalam meter. Lingkaran digambar dulu, lalu titik di atasnya.
                const lingkaran = L.circle(titik, {
                    radius: akurasi,
                    color: '#2563eb',
                    weight: 1,
                    fillColor: '#2563eb',
                    fillOpacity: 0.15,
                });
                const titikPusat = L.circleMarker(titik, {
                    radius: 8,
                    color: '#ffffff',
                    weight: 2,
                    fillColor: '#2563eb',
                    fillOpacity: 1,
                });
                penandaLokasiRef.current = L.layerGroup([lingkaran, titikPusat]).addTo(map);
                setAkurasiGps(Math.round(akurasi));
                setPesanLokasi(null);
                if (posisiPertama) {
                    map.setView(titik, Math.min(ZOOM_LOKASI, map.getMaxZoom()));
                    posisiPertama = false;
                }
                setMencariLokasi(false);
                if (akurasi <= AKURASI_CUKUP) {
                    hentikanPantauLokasi();
                }
            },
            (galat) => {
                // Izin ditolak tidak mungkin pulih, jadi pencarian dihentikan.
                if (galat.code === galat.PERMISSION_DENIED) {
                    hentikanPantauLokasi();
                    setMencariLokasi(false);
                    setPesanLokasi('Izin lokasi ditolak. Aktifkan izin lokasi di browser.');
                    return;
                }
                // Posisi belum tersedia bisa berubah dalam hitungan detik, jadi pencarian tetap berjalan
                // sampai batas waktu. Pesan ini menjelaskan penyebab yang paling umum di perangkat.
                setPesanLokasi(
                    'Sinyal lokasi belum tersedia. Pastikan Layanan Lokasi dan Wi-Fi aktif. Pencarian masih berjalan.'
                );
            },
            { enableHighAccuracy: true, maximumAge: 0 }
        );

        // Batas waktu menghentikan pemantauan, walaupun akurasinya belum cukup baik.
        batasWaktuLokasiRef.current = window.setTimeout(() => {
            hentikanPantauLokasi();
            setMencariLokasi(false);
        }, BATAS_WAKTU_LOKASI);
    };

    useEffect(() => {
        if (!mapRef.current) return;
        // Kontrol zoom dibuat sendiri di kanan bawah. View awal wajib ada sebelum peta dipakai.
        const map = L.map(mapRef.current, { zoomControl: false, center: [-1.6, 103.6], zoom: 10 });
        mapInstanceRef.current = map;
        return () => {
            map.remove();
            mapInstanceRef.current = null;
            penandaLokasiRef.current = null;
            if (pantauLokasiRef.current !== null) {
                navigator.geolocation.clearWatch(pantauLokasiRef.current);
                pantauLokasiRef.current = null;
            }
            if (batasWaktuLokasiRef.current !== null) {
                window.clearTimeout(batasWaktuLokasiRef.current);
                batasWaktuLokasiRef.current = null;
            }
        };
    }, [sudahLogin]);

    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map) return;
        const config = BASEMAPS[basemap];
        tileLayerRef.current?.remove();
        tileLayerRef.current?.remove();
        // Batas zoom peta mengikuti basemap aktif, agar OSM tidak kosong saat zoom di atas 19.
        map.setMaxZoom(config.maxZoom);
        tileLayerRef.current = buatLayerBasemap(config).addTo(map);
    }, [basemap, sudahLogin]);

    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map || loading || error) return;

        layerRef.current?.remove();
        const grup = L.layerGroup().addTo(map);
        layerRef.current = grup;

        const animasi = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Hanya satu tingkat wilayah yang tampil, agar poligon tidak tumpang tindih.
        // Kelurahan terpilih > kecamatan terpilih > kab/kota terpilih.
        const fiturAktif: PetaFeature | undefined = kelurahan
            ? data.kelurahan.find(
                  (f) => f.properties.WADMKC === kecamatan && f.properties.NAMOBJ === kelurahan,
              )
            : kecamatan
              ? data.kecamatan.find((f) => f.properties.NAMOBJ === kecamatan)
              : data.kabkota.find((f) => f.properties.NAMOBJ === kabkota);

        // Opasitas slider dipakai sebagai batas atas. Poligon tunggal memakai nilai relatif,
        // supaya tetap lebih transparan daripada poligon unit.
        const gaya = kelurahan
            ? { color: '#0f766e', weight: 3, fillOpacity: opasitasRef.current * 0.6, faktorOpasitas: 0.6 }
            : kecamatan
              ? { color: '#2563eb', weight: 3, fillOpacity: opasitasRef.current * 0.6, faktorOpasitas: 0.6 }
              : { color: '#1e293b', weight: 2, fillOpacity: opasitasRef.current * 0.2, faktorOpasitas: 0.2 };

        // Tanpa kelurahan terpilih, unit digambar satu per satu dengan warna berbeda:
        // kab/kota -> kecamatan di dalamnya, kecamatan -> kelurahan di dalamnya.
        // Hover menaikkan opacity isi, supaya unit yang disorot terlihat jelas.
        const unitBagi = kelurahan
            ? []
            : kecamatan
              ? data.kelurahan.filter((f) => f.properties.WADMKC === kecamatan)
              : kabkota
                ? data.kecamatan.filter((f) => f.properties.WADMKK === kabkota)
                : [];
        if (unitBagi.length > 0) {
            const urutan = new Map(unitBagi.map((f, i) => [f.properties.NAMOBJ, i]));
            const poligon = L.geoJSON(unitBagi as GeoJSON.Feature[], {
                style: (feature) => {
                    const warna = warnaUnit(urutan.get(feature?.properties?.NAMOBJ) ?? 0);
                    return { color: warna, weight: 2, fillColor: warna, fillOpacity: opasitasRef.current, faktorOpasitas: 1 };
                },
                onEachFeature: (feature, layer) => {
                    const nama = feature.properties.NAMOBJ as string;
                    layer.bindTooltip(nama, { sticky: true });
                    layer.on('mouseover', () => {
                        (layer as L.Path).setStyle({
                            fillOpacity: Math.min(1, opasitasRef.current + 0.35),
                            weight: 3,
                        });
                    });
                    layer.on('mouseout', () => {
                        (layer as L.Path).setStyle({ fillOpacity: opasitasRef.current, weight: 2 });
                    });
                    // Klik poligon memilih wilayah tersebut, sama seperti memilih dropdown.
                    layer.on('click', () => {
                        const props = feature.properties;
                        if (kecamatan) {
                            setKabkota(props.WADMKK);
                            setKecamatan(props.WADMKC ?? '');
                            setKelurahan(props.NAMOBJ);
                        } else {
                            setKabkota(props.WADMKK);
                            setKecamatan(props.NAMOBJ);
                            setKelurahan('');
                        }
                    });
                },
            }).addTo(grup);

            map.fitBounds(poligon.getBounds(), {
                animate: animasi,
                padding: [24, 24],
            });
            return;
        }

        const sumber = fiturAktif ? [fiturAktif] : data.kabkota;
        const poligon = L.geoJSON(sumber as GeoJSON.Feature[], { style: gaya }).addTo(grup);

        if (fiturAktif) {
            poligon.bindTooltip(fiturAktif.properties.NAMOBJ);
        }

        if (sumber.length > 0) {
            map.fitBounds(poligon.getBounds(), {
                animate: animasi,
                padding: [24, 24],
            });
        }
    }, [data, loading, error, kabkota, kecamatan, kelurahan, sudahLogin]);

    // Transparansi hanya mengubah style poligon yang sudah tampil, tanpa menggambar ulang atau mengubah zoom.
    useEffect(() => {
        opasitasRef.current = opasitas;
        const grup = layerRef.current;
        if (!grup) return;

        grup.eachLayer((layer) => {
            if (layer instanceof L.GeoJSON) {
                layer.eachLayer((sub) => {
                    if (sub instanceof L.Path) {
                        const faktor = (sub.options as L.PathOptions & { faktorOpasitas?: number }).faktorOpasitas ?? 1;
                        sub.setStyle({ fillOpacity: Math.min(1, opasitas * faktor) });
                    }
                });
            }
        });
    }, [opasitas]);

    const daftarKabkota = data.kabkota.map((f) => f.properties.NAMOBJ);
    const daftarKecamatan = data.kecamatan
        .filter((f) => f.properties.WADMKK === kabkota)
        .map((f) => f.properties.NAMOBJ);
    const daftarKelurahan = kecamatan
        ? data.kelurahan
              .filter((f) => f.properties.WADMKC === kecamatan)
              .map((f) => f.properties.NAMOBJ)
        : [];
    const filterPeta = (
        <PanelPeta
            terbuka={panelTerbuka}
            onTerbuka={setPanelTerbuka}
            logo={
                <div className={`flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg font-bold shadow-sm ${logoUrl ? '' : 'bg-primary text-primary-foreground'}`}>
                    {logoUrl ? <img src={logoUrl} alt="" className="size-8 rounded-lg object-contain" /> : <Building className="size-4" aria-hidden="true" />}
                </div>
            }
            tampilkanIdentitas={!sudahLogin}
            nama={appName || 'PERKIM'}
            subjudul="Peta Wilayah Kota Jambi"
            aksi={
                sudahLogin ? null : (
                    <Button asChild className="min-h-9 w-full">
                        <Link href={route('login')}>Login</Link>
                    </Button>
                )
            }
            kabkota={kabkota}
            onKabkota={(v) => {
                setKabkota(v);
                setKecamatan('');
                setKelurahan('');
            }}
            daftarKabkota={daftarKabkota}
            kecamatan={kecamatan}
            onKecamatan={(v) => {
                setKecamatan(v === SEMUA_WILAYAH ? '' : v);
                setKelurahan('');
            }}
            daftarKecamatan={daftarKecamatan}
            kelurahan={kelurahan}
            onKelurahan={(v) => setKelurahan(v === SEMUA_WILAYAH ? '' : v)}
            opasitas={opasitas}
            onOpasitas={setOpasitas}
            daftarKelurahan={daftarKelurahan}
            portalContainer={layarPenuh ? kontainerRef.current : null}
        />
    );

    const petaContent = (
        <div ref={kontainerRef} className="absolute inset-0 z-0 isolate bg-background">
            {/* Outline fokus hanya untuk container saat navigasi keyboard. Elemen anak (SVG poligon) tidak menampilkan outline saat diklik. */}
            <div ref={mapRef} className="absolute inset-0 outline-none focus-visible:outline-2 focus-visible:outline-ring [&_*]:!outline-none" />
            {filterPeta}
            <LayerPeta basemap={basemap} onBasemap={setBasemap} geser={panelTerbuka} />
            {/* Tumpukan kontrol kanan bawah. Jarak bawah 3rem menyisakan ruang untuk atribusi Leaflet. */}
            <div className="absolute bottom-12 right-3 z-[1000] flex flex-col items-end gap-2">
                {pesanLokasi && (
                    <p role="alert" className="max-w-56 rounded-md bg-background/95 px-3 py-2 text-right text-sm text-destructive shadow-xs">
                        {pesanLokasi}
                    </p>
                )}
                {akurasiGps !== null && (
                    <p className="max-w-56 rounded-md bg-background/95 px-3 py-2 text-right text-sm text-muted-foreground shadow-xs">
                        Akurasi GPS: ±{akurasiGps} m
                        <span className="block text-xs">Lingkaran biru menunjukkan area perkiraan posisi Anda.</span>
                        {akurasiGps > AKURASI_RENDAH && (
                            <span className="block text-xs text-destructive">
                                Akurasi rendah. Coba di area terbuka untuk sinyal GPS yang lebih baik.
                            </span>
                        )}
                    </p>
                )}
                <Button
                    variant="outline"
                    size="icon"
                    onClick={lokasiSaya}
                    disabled={mencariLokasi}
                    aria-label="Lokasi saya"
                    title="Lokasi saya"
                    className="bg-background shadow-md"
                >
                    <LocateFixed aria-hidden="true" className={`size-6 text-blue-600 ${mencariLokasi ? 'animate-pulse' : ''}`} />
                </Button>
                <Button
                    variant="outline"
                    size="icon"
                    onClick={togglePetaLayarPenuh}
                    aria-label={layarPenuh ? 'Keluar layar penuh' : 'Layar penuh'}
                    title={layarPenuh ? 'Keluar layar penuh' : 'Layar penuh'}
                    className="bg-background shadow-md"
                >
                    {layarPenuh ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
                </Button>
                <div className="flex flex-col overflow-hidden rounded-md border bg-background shadow-md">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => mapInstanceRef.current?.zoomIn()}
                        aria-label="Perbesar"
                        title="Perbesar"
                        className="rounded-none"
                    >
                        <Plus aria-hidden="true" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => mapInstanceRef.current?.zoomOut()}
                        aria-label="Perkecil"
                        title="Perkecil"
                        className="rounded-none border-t"
                    >
                        <Minus aria-hidden="true" />
                    </Button>
                </div>
            </div>
            {loading && (
                <p role="status" className="absolute bottom-4 left-4 z-[1000] rounded-md bg-background/95 px-3 py-2 text-sm text-muted-foreground shadow-xs">
                    Memuat data peta...
                </p>
            )}
            {!loading && error && (
                <div role="alert" className="absolute bottom-4 left-4 z-[1000] flex flex-col items-start gap-3 rounded-md bg-background/95 p-3 shadow-xs">
                    <p className="text-sm text-destructive">{error}</p>
                    <Button variant="outline" onClick={muatData} className="min-h-11">
                        Coba lagi
                    </Button>
                </div>
            )}
            {!loading && !error && data.kabkota.length === 0 && (
                <p className="absolute bottom-4 left-4 z-[1000] rounded-md bg-background/95 px-3 py-2 text-sm text-muted-foreground shadow-xs">
                    Data tidak ditemukan.
                </p>
            )}
        </div>
    );

    if (sudahLogin) {
        return (
            <>
                <Head title="Peta Wilayah" />
                <ThemeProvider defaultTheme="light" storageKey="perkim_theme">
                    <SidebarProvider defaultOpen={true}>
                        <AppSidebar />
                        <SidebarInset className="min-h-svh flex flex-col bg-muted/20">
                            <Header fixed={true} />
                            <div className="relative flex-1 min-h-[calc(100svh-4rem)]">{petaContent}</div>
                        </SidebarInset>
                    </SidebarProvider>
                </ThemeProvider>
            </>
        );
    }

    return (
        <>
            <Head title="Peta Wilayah" />
            <div className="relative h-svh overflow-hidden">
                <div className="absolute inset-0">
                    {petaContent}
                </div>
            </div>
        </>
    );
}


