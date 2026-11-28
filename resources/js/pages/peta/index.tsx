import { useEffect, useRef, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import type { PageProps } from '@/types';
import { Building, Maximize, Minimize, Minus, Plus } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import {
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
    Sidebar,
    SidebarContent,
    SidebarHeader,
    SidebarFooter,
    SidebarRail,
} from '@/components/ui/sidebar';
import { BASEMAPS, BasemapId, DEFAULT_BASEMAP, buatLayerBasemap } from '@/lib/map-basemaps';
import { ThemeProvider } from '@/context/theme-provider';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { Header } from '@/components/layout/header';
import { FilterPeta } from '@/components/peta/filter-peta';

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

    const [data, setData] = useState<DataPeta>(KOSONG);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [basemap, setBasemap] = useState<BasemapId>(DEFAULT_BASEMAP);
    // Kedua panel default-nya minimize saat pertama kali dibuka.
    const [filterTerbuka, setFilterTerbuka] = useState(false);
    const [layerTerbuka, setLayerTerbuka] = useState(false);
    const [kabkota, setKabkota] = useState<string>('');
    const [kecamatan, setKecamatan] = useState<string>('');
    const [kelurahan, setKelurahan] = useState<string>('');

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

    useEffect(() => {
        if (!mapRef.current) return;
        // Kontrol zoom dibuat sendiri di kanan bawah. View awal wajib ada sebelum peta dipakai.
        const map = L.map(mapRef.current, { zoomControl: false, center: [-1.6, 103.6], zoom: 10 });
        mapInstanceRef.current = map;
        return () => {
            map.remove();
            mapInstanceRef.current = null;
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

        const gaya = kelurahan
            ? { color: '#0f766e', weight: 3, fillOpacity: 0.15 }
            : kecamatan
              ? { color: '#2563eb', weight: 3, fillOpacity: 0.15 }
              : { color: '#1e293b', weight: 2, fillOpacity: 0.05 };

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
        <FilterPeta
            kabkota={kabkota}
            basemap={basemap}
            onBasemap={setBasemap}
            filterTerbuka={filterTerbuka}
            onFilterTerbuka={setFilterTerbuka}
            layerTerbuka={layerTerbuka}
            onLayerTerbuka={setLayerTerbuka}
            onKabkota={(v) => {
                setKabkota(v);
                setKecamatan('');
                setKelurahan('');
            }}
            daftarKabkota={daftarKabkota}
            kecamatan={kecamatan}
            onKecamatan={(v) => {
                setKecamatan(v);
                setKelurahan('');
            }}
            daftarKecamatan={daftarKecamatan}
            kelurahan={kelurahan}
            onKelurahan={setKelurahan}
            daftarKelurahan={daftarKelurahan}
            portalContainer={layarPenuh ? kontainerRef.current : null}
        />
    );

    const petaContent = (
        <div ref={kontainerRef} className="absolute inset-0 z-0 isolate bg-background">
            <div ref={mapRef} className="absolute inset-0" />
            {filterPeta}
            {/* Tumpukan kontrol kanan bawah. Jarak bawah 3rem menyisakan ruang untuk atribusi Leaflet. */}
            <div className="absolute bottom-12 right-3 z-[1000] flex flex-col gap-2">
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
                <header className="absolute inset-x-0 top-0 z-[1000] flex h-14 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className={`flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg font-bold shadow-sm ${logoUrl ? '' : 'bg-primary text-primary-foreground'}`}>
                            {logoUrl ? <img src={logoUrl} alt="" className="size-8 rounded-lg object-contain" /> : <Building className="size-4" aria-hidden="true" />}
                        </div>
                        <div className="grid min-w-0 text-left text-sm leading-tight">
                            <span className="truncate font-bold tracking-tight text-foreground">{appName || 'PERKIM'}</span>
                            <span className="truncate text-[11px] text-muted-foreground">Peta Wilayah Kota Jambi</span>
                        </div>
                    </div>
                    <Button asChild size="sm" className="min-h-9 shrink-0">
                        <Link href={route('login')}>Login</Link>
                    </Button>
                </header>

                <div className="absolute inset-x-0 bottom-0 top-14">
                    {petaContent}
                </div>
            </div>
        </>
    );
}


