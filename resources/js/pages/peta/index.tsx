import { useEffect, useRef, useState } from "react";
import { Head, Link, usePage } from "@inertiajs/react";
import type { PageProps } from "@/types";
import {
    Building,
    LocateFixed,
    LogIn,
    Maximize,
    Minimize,
    Minus,
    Moon,
    Plus,
    Sun,
} from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import {
    BASEMAPS,
    BasemapId,
    DEFAULT_BASEMAP,
    buatLayerBasemap,
} from "@/lib/map-basemaps";
import "@/lib/smooth-wheel-zoom";
import { ThemeProvider, useTheme } from "@/context/theme-provider";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Header } from "@/components/layout/header";
import {
    LayerPeta,
    PanelInfrastruktur,
    PanelPeta,
    SEMUA_WILAYAH,
    type MenuInfrastruktur,
} from "@/components/peta/panel-peta";

// Menu kategori infrastruktur. Menu baru cukup ditambah ke daftar ini.
const MENU_INFRASTRUKTUR: MenuInfrastruktur[] = [
    { id: "kwh", label: "KWH Meter PJU" },
    { id: "lpju", label: "LPJU Jalan" },
];
import { buatIkonDotLpju, buatIkonPanelKwh } from "@/components/peta/ikon-lpju";
import {
    ModalTabelTitik,
    type BarisTitikPeta,
} from "@/components/peta/modal-tabel-titik";
import {
    Command,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";

type Level = "kabkota" | "kecamatan" | "kelurahan";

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
    type: "Feature";
    properties: PetaProperties;
    geometry: GeoJSON.Geometry;
}

interface DataPeta {
    kabkota: PetaFeature[];
    kecamatan: PetaFeature[];
    kelurahan: PetaFeature[];
}

const KOSONG: DataPeta = { kabkota: [], kecamatan: [], kelurahan: [] };

// Teks dari server dimasukkan ke HTML popup, jadi karakter khusus perlu di-escape.
const escapeHtml = (teks: string): string =>
    teks
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

// Titik LPJU dari endpoint peta.lpju.
interface TitikLpju {
    id: number;
    kode_pju: string;
    nama_pju: string | null;
    kategori: string;
    kode_panel: string | null;
    nama_panel: string | null;
    sumber_daya: string;
    nama_jalan: string | null;
    alamat_lokasi: string | null;
    rt: string | null;
    rw: string | null;
    jenis_lampu: string | null;
    jenis_tiang: string | null;
    tinggi_tiang_m: number | null;
    jenis_lengan: string | null;
    jumlah_mata_lampu: number;
    daya_watt: number | null;
    tahun_pasang: number | null;
    pemeriksaan_terakhir: string | null;
    perbaikan_terakhir: string | null;
    lat: number;
    lng: number;
    kondisi: string | null;
    status_lampu: string | null;
    warna: string | null;
}

// Panel KWH dari endpoint peta.panel.
interface PanelKwh {
    id: number;
    kode_panel: string;
    nama_panel: string | null;
    alamat_lokasi: string | null;
    rt: string | null;
    rw: string | null;
    daya_va: number | null;
    jenis_tarif: string;
    jumlah_titik: number;
    lat: number;
    lng: number;
    status_panel: string;
}

// Label tampilan untuk nilai enum, sama dengan form PJU.
const LABEL_KATEGORI: Record<string, string> = {
    jalan: "Jalan",
    pemukiman: "Pemukiman",
};

const LABEL_SUMBER_DAYA: Record<string, string> = {
    pln: "PLN",
    solar_cell: "Solar Cell",
    hybrid: "Hybrid",
};

const LABEL_JENIS_TARIF: Record<string, string> = {
    meterisasi: "Meterisasi",
    abodemen: "Abodemen",
    non_pln: "Non PLN",
};

const LABEL_JENIS_LENGAN: Record<string, string> = {
    single: "Single",
    double: "Double",
    triple: "Triple",
    sorot: "Sorot",
};

// Menggabungkan alamat, RT, dan RW menjadi satu baris. Bagian yang kosong dilewati.
const formatAlamat = (
    alamat: string | null,
    rt: string | null,
    rw: string | null,
): string => {
    const bagianRtRw = [rt ? `RT ${rt}` : null, rw ? `RW ${rw}` : null]
        .filter(Boolean)
        .join(" / ");
    return [alamat, bagianRtRw].filter(Boolean).join(", ") || "-";
};

// Isi sel popup. Nilai kosong tampil sebagai "-".
const nilaiPopup = (nilai: string | number | null | undefined): string =>
    escapeHtml(
        nilai === null || nilai === undefined || nilai === ""
            ? "-"
            : String(nilai),
    );

// Popup ditampilkan sebagai tabel dua kolom: label di kiri, nilai di kanan.
// Baris dengan label kosong dilewati agar tabel tidak menampilkan baris kosong.
const tabelPopup = (
    baris: [string, string | number | null | undefined][],
): string =>
    `<table class="popup-tabel"><tbody>${baris
        .map(
            ([label, nilai]) =>
                `<tr><th>${escapeHtml(label)}</th><td>${nilaiPopup(nilai)}</td></tr>`,
        )
        .join("")}</tbody></table>`;

const LABEL_STATUS_PANEL: Record<string, string> = {
    normal: "Normal",
    gangguan: "Gangguan",
    rusak: "Rusak",
};

// Uji titik dalam poligon (ray casting) untuk satu ring koordinat [lng, lat].
function ringMengandungTitik(
    ring: number[][],
    lng: number,
    lat: number,
): boolean {
    let dalam = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (
            yi > lat !== yj > lat &&
            lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
        ) {
            dalam = !dalam;
        }
    }
    return dalam;
}

// Titik dianggap di dalam jika berada di dalam ring luar dan tidak berada di dalam lubang.
function titikDalamGeometri(
    lng: number,
    lat: number,
    geometri: GeoJSON.Geometry,
): boolean {
    const poligon =
        geometri.type === "Polygon"
            ? [geometri.coordinates]
            : geometri.type === "MultiPolygon"
              ? geometri.coordinates
              : [];
    return poligon.some(([luar, ...lubang]) => {
        if (!ringMengandungTitik(luar, lng, lat)) return false;
        return !lubang.some((ring) => ringMengandungTitik(ring, lng, lat));
    });
}

function kelompokkan(fitur: PetaFeature[]): DataPeta {
    const hasil: DataPeta = { kabkota: [], kecamatan: [], kelurahan: [] };
    for (const f of fitur) {
        hasil[f.properties.level].push(f);
    }
    return hasil;
}

// Galat balasan pencarian jalan. Dibedakan dari galat jaringan agar pesannya tepat.
class PencarianGagal extends Error {}

// Hasil jalan dari Photon (Komoot). Photon hanya memberi titik dan kotak batas (extent), bukan geometri jalan.
interface JalanHasil {
    nama: string;
    kecamatan: string | null;
    // Kotak batas [barat, utara, timur, selatan] dari extent Photon, dipakai untuk memfokuskan peta.
    extent: [number, number, number, number] | null;
    lat: number;
    lng: number;
    // ID way OSM (misal "W654222260") untuk mengambil garis jalan dari Nominatim.
    osmId: string | null;
}

// Bentuk fitur dari Photon yang dipakai. Hanya field yang dibaca di sini.
interface PhotonFeature {
    geometry: { coordinates: [number, number] };
    properties: {
        name?: string;
        type?: string;
        osm_type?: string;
        osm_id?: number;
        osm_key?: string;
        countrycode?: string;
        district?: string;
        extent?: [number, number, number, number];
    };
}

// Palet warna untuk membedakan kecamatan atau kelurahan. Warna diberikan berdasarkan nomor urut.
// Warna yang sama bisa muncul lagi di kecamatan lain, karena hanya satu kecamatan tampil per waktu.
const PALET_KECAMATAN = [
    "#2563eb",
    "#dc2626",
    "#16a34a",
    "#ca8a04",
    "#9333ea",
    "#0891b2",
    "#ea580c",
    "#db2777",
    "#4f46e5",
    "#65a30d",
    "#0d9488",
    "#be123c",
];

function warnaUnit(urutan: number): string {
    return PALET_KECAMATAN[urutan % PALET_KECAMATAN.length];
}

// Kategori OSM yang dianggap tempat di hasil pencarian. Mencakup fasilitas umum (bandara, rumah sakit, sekolah)
// dan ruang publik (taman, alun-alun, tempat wisata).
const KATEGORI_TEMPAT = [
    "amenity",
    "tourism",
    "shop",
    "leisure",
    "landuse",
    "building",
    "aeroway",
    "place",
    "office",
    "healthcare",
    "historic",
    "railway",
    "public_transport",
    "man_made",
];

// Nilai skala yang dipilih untuk batang skala, dalam meter.
const NILAI_SKALA = [
    1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000,
    100000,
];

// Batang skala memakai nilai terbesar yang panjangnya tidak lebih dari 100 px. Resolusi dihitung dari zoom dan lintang.
// Rasio 1:N memakai 96 DPI (0,2646 mm per piksel), sehingga N = meter per piksel / 0,0002646.
function hitungSkala(
    zoom: number,
    lintang: number,
): { panjang: number; label: string; rasio: string } {
    const meterPerPiksel =
        (156543.03392 * Math.cos((lintang * Math.PI) / 180)) /
        Math.pow(2, zoom);
    let nilai = NILAI_SKALA[0];
    for (const n of NILAI_SKALA) {
        if (n / meterPerPiksel <= 100) nilai = n;
    }
    const rasio = Math.round(meterPerPiksel / 0.0002646);
    return {
        panjang: Math.round(nilai / meterPerPiksel),
        label: nilai >= 1000 ? `${nilai / 1000} km` : `${nilai} m`,
        rasio: `1:${rasio.toLocaleString("id-ID")}`,
    };
}

// Ikon pin untuk jalan dan tempat. Warna isi pin mengikuti warna garis jalan yang dipilih di panel.
function buatIkonPin(warna: string): L.DivIcon {
    return L.divIcon({
        className: "pin-tempat",
        html: `<svg width="28" height="36" viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg"><path d="M14 0C6.27 0 0 6.27 0 14c0 9.8 14 22 14 22s14-12.2 14-22C28 6.27 21.73 0 14 0z" fill="${warna}" stroke="#ffffff" stroke-width="2"/><circle cx="14" cy="14" r="5" fill="#ffffff"/></svg>`,
        iconSize: [28, 36],
        iconAnchor: [14, 36],
        tooltipAnchor: [0, -30],
    });
}

// Pencarian GPS berhenti saat akurasi sudah sampai batas ini (meter), atau setelah batas waktu.
const AKURASI_CUKUP = 5;
const BATAS_WAKTU_LOKASI = 15000;
// Di atas nilai ini, posisi dianggap kurang akurat dan pengguna diberi catatan.
const AKURASI_RENDAH = 100;
// Zoom saat peta berpindah ke lokasi perangkat. Dibatasi oleh zoom maksimum basemap aktif.
const ZOOM_LOKASI = 18;
// Zoom saat memfokuskan satu KWH atau PJU dari tabel.
const ZOOM_TITIK = 20;
// Zoom minimal untuk menampilkan garis jalan. Di bawah nilai ini, jalan ditandai dengan pin.
const ZOOM_GARIS = 16;
// Batas tunggu Photon. Setelah itu pencarian jalan dan tempat dihentikan, sedangkan kecamatan dan kelurahan lokal tetap jalan.
const BATAS_WAKTU_PHOTON = 5000;
// Jeda setelah pengguna berhenti mengetik sebelum request ke Photon dikirim.
const JEDA_KETIK_PHOTON = 400;
// Pusat Kota Jambi untuk location bias Photon. Hasil di sekitar pusat diutamakan, tanpa membuang hasil lain.
const PUSAT_KOTA_JAMBI = { lat: -1.6101, lng: 103.6131 };

// Tombol tema tunggal. Mode terang menampilkan bulan (klik untuk gelap), mode gelap menampilkan matahari (klik untuk terang).
function TombolTema() {
    const { resolvedTheme, setTheme } = useTheme();
    const gelap = resolvedTheme === "dark";
    const label = gelap ? "Ganti ke mode terang" : "Ganti ke mode gelap";
    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(gelap ? "light" : "dark")}
            aria-label={label}
            title={label}
            className="rounded-none"
        >
            {gelap ? (
                <Sun aria-hidden="true" className="size-6" />
            ) : (
                <Moon aria-hidden="true" className="size-6" />
            )}
        </Button>
    );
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
    // Titik dan radius akurasi GPS perangkat. Dibuat saat tombol Lokasi saya diklik.
    const penandaLokasiRef = useRef<L.LayerGroup | null>(null);
    const [mencariLokasi, setMencariLokasi] = useState(false);
    const [pesanLokasi, setPesanLokasi] = useState<string | null>(null);
    // Akurasi GPS terakhir dalam meter. Null berarti belum ada posisi yang diterima.
    const [akurasiGps, setAkurasiGps] = useState<number | null>(null);
    const pantauLokasiRef = useRef<number | null>(null);
    const batasWaktuLokasiRef = useRef<number | null>(null);
    // Zoom dan lintang tengah peta, dipakai untuk menghitung batang skala di bawah kontrol zoom.
    const [zoomPeta, setZoomPeta] = useState<number>(10);
    const [lintangPeta, setLintangPeta] = useState<number>(-1.6);

    const [data, setData] = useState<DataPeta>(KOSONG);
    // Titik LPJU aktif, ditampilkan sebagai penanda di peta.
    const [titikLpju, setTitikLpju] = useState<TitikLpju[]>([]);
    const lpjuLayerRef = useRef<L.LayerGroup | null>(null);
    // Panel KWH aktif, ditampilkan sebagai penanda kotak petir agar berbeda dari dot PJU.
    const [panelKwh, setPanelKwh] = useState<PanelKwh[]>([]);
    const panelLayerRef = useRef<L.LayerGroup | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [basemap, setBasemap] = useState<BasemapId>(DEFAULT_BASEMAP);
    // Panel kiri default-nya tertutup saat pertama kali dibuka.
    const [panelTerbuka, setPanelTerbuka] = useState(false);
    // Menu infrastruktur: checkbox menentukan icon di peta, titik tiga membuka tombol Tabel.
    const [infraTampil, setInfraTampil] = useState<string[]>([]);
    const [menuInfraTerbuka, setMenuInfraTerbuka] = useState<string | null>(null);
    const [tabelInfraAktif, setTabelInfraAktif] = useState<string | null>(null);
    const [kabkota, setKabkota] = useState<string>("");
    const [kecamatan, setKecamatan] = useState<string>("");
    const [kelurahan, setKelurahan] = useState<string>("");
    // Transparansi isi poligon, 0 (transparan) sampai 1 (penuh). Diatur dari slider di panel filter.
    const [opasitas, setOpasitas] = useState<number>(0.25);
    // Dibaca oleh handler hover dan style saat peta digambar, tanpa menggambar ulang saat slider digeser.
    const opasitasRef = useRef<number>(opasitas);
    // Warna dan transparansi garis jalan. Dipakai saat garis dibuat, dan diterapkan ke garis yang sudah tampil.
    const [warnaGaris, setWarnaGaris] = useState<string>("#dc2626");
    const [opasitasGaris, setOpasitasGaris] = useState<number>(0.6);
    const warnaGarisRef = useRef<string>(warnaGaris);
    const opasitasGarisRef = useRef<number>(opasitasGaris);
    // Pencarian lokasi di atas peta. Jalan dan tempat umum datang dari Photon, sedangkan kecamatan dan kelurahan dari data lokal.
    const [kataCari, setKataCari] = useState("");
    const [cariTerbuka, setCariTerbuka] = useState(false);
    const [jalanHasil, setJalanHasil] = useState<JalanHasil[]>([]);
    const [tempatHasil, setTempatHasil] = useState<JalanHasil[]>([]);
    const [mencariJalan, setMencariJalan] = useState(false);
    const [pesanCari, setPesanCari] = useState<string | null>(null);
    const cariAbortRef = useRef<AbortController | null>(null);
    const jalanLayerRef = useRef<L.LayerGroup | null>(null);
    // Pin dan garis jalan terpilih. Pin tampil di bawah ZOOM_GARIS, lalu garis yang tampil.
    const penandaJalanRef = useRef<L.Marker | null>(null);
    const garisJalanRef = useRef<L.GeoJSON | null>(null);
    const zoomPilihJalanRef = useRef<number | null>(null);
    const garisAmbilRef = useRef<AbortController | null>(null);
    const kontainerCariRef = useRef<HTMLDivElement>(null);

    // Data hanya berisi Kota Jambi, jadi kab/kota pertama langsung dipilih.
    useEffect(() => {
        if (!kabkota && data.kabkota.length > 0) {
            setKabkota(data.kabkota[0].properties.NAMOBJ);
        }
    }, [data, kabkota]);

    const muatData = () => {
        setLoading(true);
        setError(null);
        fetch(route("peta.data"), { headers: { Accept: "application/json" } })
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json() as Promise<PetaFeature[]>;
            })
            .then((fitur) => setData(kelompokkan(fitur)))
            .catch(() =>
                setError(
                    "Data peta gagal dimuat. Periksa koneksi, lalu coba lagi.",
                ),
            )
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        muatData();
    }, []);

    // Titik LPJU diambil terpisah dari data wilayah. Kegagalan di sini tidak menghalangi peta.
    useEffect(() => {
        fetch(route("peta.lpju"), { headers: { Accept: "application/json" } })
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json() as Promise<TitikLpju[]>;
            })
            .then((titik) => setTitikLpju(titik))
            .catch(() => setTitikLpju([]));
    }, []);

    // Panel KWH diambil terpisah, sama seperti LPJU. Kegagalan tidak menghalangi peta.
    useEffect(() => {
        fetch(route("peta.panel"), { headers: { Accept: "application/json" } })
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json() as Promise<PanelKwh[]>;
            })
            .then((panel) => setPanelKwh(panel))
            .catch(() => setPanelKwh([]));
    }, []);

    // Penanda panel KWH digambar ulang saat data berubah.
    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map) return;
        panelLayerRef.current?.remove();
        const grup = L.layerGroup();
        for (const p of panelKwh) {
            L.marker([p.lat, p.lng], { icon: buatIkonPanelKwh(p.status_panel) })
                .bindPopup(
                    `<strong>${escapeHtml(p.nama_panel ?? p.kode_panel)}</strong>` +
                        tabelPopup([
                            ["Kode panel", p.kode_panel],
                            [
                                "Alamat",
                                formatAlamat(p.alamat_lokasi, p.rt, p.rw),
                            ],
                            [
                                "Status panel",
                                LABEL_STATUS_PANEL[p.status_panel] ??
                                    p.status_panel,
                            ],
                            [
                                "Jenis tarif",
                                LABEL_JENIS_TARIF[p.jenis_tarif] ??
                                    p.jenis_tarif,
                            ],
                            [
                                "Daya",
                                p.daya_va !== null ? `${p.daya_va} VA` : null,
                            ],
                            ["Jumlah titik PJU", p.jumlah_titik],
                        ]),
                )
                .addTo(grup);
        }
        // Marker hanya tampil saat menu KWH dicentang.
        if (infraTampil.includes("kwh")) grup.addTo(map);
        panelLayerRef.current = grup;
    }, [panelKwh, infraTampil]);

    // Penanda LPJU digambar ulang setiap data berubah. Layer lama dibersihkan dulu.
    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map) return;
        lpjuLayerRef.current?.remove();
        const grup = L.layerGroup();
        for (const t of titikLpju) {
            L.marker([t.lat, t.lng], { icon: buatIkonDotLpju(t.warna) })
                .bindPopup(
                    `<strong>${escapeHtml(t.nama_pju ?? t.kode_pju)}</strong>` +
                        tabelPopup([
                            ["Kode PJU", t.kode_pju],
                            [
                                "Panel",
                                t.nama_panel
                                    ? `${t.nama_panel} (${t.kode_panel ?? "-"})`
                                    : t.kode_panel,
                            ],
                            [
                                "Alamat",
                                formatAlamat(
                                    t.alamat_lokasi ?? t.nama_jalan,
                                    t.rt,
                                    t.rw,
                                ),
                            ],
                            [
                                "Kategori",
                                LABEL_KATEGORI[t.kategori] ?? t.kategori,
                            ],
                            [
                                "Sumber daya",
                                LABEL_SUMBER_DAYA[t.sumber_daya] ??
                                    t.sumber_daya,
                            ],
                            ["Status lampu", t.status_lampu],
                            ["Kondisi", t.kondisi],
                            ["Jenis lampu", t.jenis_lampu],
                            [
                                "Daya",
                                t.daya_watt !== null
                                    ? `${t.daya_watt} W`
                                    : null,
                            ],
                            ["Tahun pasang", t.tahun_pasang],
                        ]),
                )
                .addTo(grup);
        }
        // Marker hanya tampil saat menu LPJU dicentang.
        if (infraTampil.includes("lpju")) grup.addTo(map);
        lpjuLayerRef.current = grup;
    }, [titikLpju, infraTampil]);

    useEffect(() => {
        const sinkron = () => {
            const aktif = document.fullscreenElement === kontainerRef.current;
            setLayarPenuh(aktif);
            // Ukuran kontainer berubah saat masuk atau keluar layar penuh.
            mapInstanceRef.current?.invalidateSize();
        };
        document.addEventListener("fullscreenchange", sinkron);
        return () => document.removeEventListener("fullscreenchange", sinkron);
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

    // Jalan ditandai pin saat zoom di bawah ZOOM_GARIS. Pada zoom ZOOM_GARIS atau lebih, pin diganti garis jalan.
    // Jika zoom turun lagi, pin kembali tampil. Tempat selalu memakai pin, jadi tidak pernah diganti garis.
    const perbaruiTampilanJalan = () => {
        const map = mapInstanceRef.current;
        const penanda = penandaJalanRef.current;
        if (!map || !penanda || zoomPilihJalanRef.current === null) return;
        const garis = garisJalanRef.current;
        const sudahZoom = map.getZoom() >= ZOOM_GARIS;
        const titikGroup = jalanLayerRef.current;
        if (!titikGroup) return;
        if (sudahZoom && garis) {
            if (titikGroup.hasLayer(penanda)) titikGroup.removeLayer(penanda);
            if (!titikGroup.hasLayer(garis)) titikGroup.addLayer(garis);
        } else {
            if (garis && titikGroup.hasLayer(garis))
                titikGroup.removeLayer(garis);
            if (!titikGroup.hasLayer(penanda)) titikGroup.addLayer(penanda);
        }
    };

    // Memfokuskan peta ke hasil jalan terpilih. Titik dari Photon selalu ditampilkan lebih dulu.
    // Garis jalan diambil dari Nominatim lookup. Jika gagal atau lewat 5 detik, titik tetap jadi cadangan.
    // Wilayah diambil dari titik jalan. Titik di luar data (Kota Jambi) hanya ditandai di peta.
    const pilihJalan = (jalan: JalanHasil, tipe: "jalan" | "tempat") => {
        const map = mapInstanceRef.current;
        if (!map) return;
        jalanLayerRef.current?.remove();
        const titik = L.layerGroup().addTo(map);
        jalanLayerRef.current = titik;
        garisAmbilRef.current?.abort();
        const pengendaliGaris = new AbortController();
        garisAmbilRef.current = pengendaliGaris;
        const batasGaris = window.setTimeout(
            () => pengendaliGaris.abort("timeout"),
            BATAS_WAKTU_PHOTON,
        );
        if (tipe === "jalan" && jalan.osmId) {
            const url = new URL(
                route("peta.garis-jalan"),
                window.location.origin,
            );
            url.searchParams.set("osm_id", jalan.osmId);
            fetch(url, {
                signal: pengendaliGaris.signal,
                headers: { Accept: "application/json" },
            })
                .then((res) => {
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    return res.json() as Promise<GeoJSON.Geometry | null>;
                })
                .then((geometri) => {
                    if (!geometri) return;
                    if (jalanLayerRef.current !== titik) return;
                    // Garis memakai warna dan transparansi yang dipilih di panel. Nama jalan tampil sebagai label di atas garis.
                    garisJalanRef.current = L.geoJSON(geometri, {
                        style: {
                            color: warnaGarisRef.current,
                            weight: 5,
                            opacity: opasitasGarisRef.current,
                        },
                    }).bindTooltip(jalan.nama, {
                        sticky: true,
                        permanent: true,
                        direction: "center",
                        className: "label-jalan",
                    });
                    perbaruiTampilanJalan();
                })
                .catch(() => {
                    // Garis gagal diambil: titik dari Photon tetap ditampilkan.
                })
                .finally(() => window.clearTimeout(batasGaris));
        } else {
            window.clearTimeout(batasGaris);
        }
        // Jalan dan tempat sama-sama memakai ikon pin merah. Pada jalan, pin diganti garis saat zoom cukup dekat.
        const penanda = L.marker([jalan.lat, jalan.lng], {
            icon: buatIkonPin(warnaGarisRef.current),
            opacity: opasitasGarisRef.current,
        });
        penanda.bindTooltip(jalan.nama, { sticky: true }).addTo(titik);
        penandaJalanRef.current = penanda;
        garisJalanRef.current = null;
        // Peta selalu dipusatkan ke titik pin, agar pin tepat di tengah saat diklik dan zoom.
        // Zoom dasar dihitung dari extent (jika ada) agar ukuran jalan tetap pas di layar, tapi pusatnya tetap di pin.
        if (jalan.extent) {
            const [barat, utara, timur, selatan] = jalan.extent;
            const batas = L.latLngBounds([selatan, barat], [utara, timur]);
            // Padding getBoundsZoom dijumlahkan: 40 kiri-kanan dan 40 atas-bawah, jadi totalnya 80.
            zoomPilihJalanRef.current = Math.min(
                map.getBoundsZoom(batas, false, L.point(80, 80)),
                ZOOM_LOKASI,
            );
        } else {
            zoomPilihJalanRef.current = ZOOM_LOKASI;
        }
        map.setView([jalan.lat, jalan.lng], zoomPilihJalanRef.current);
        if (!pilihWilayahDariTitik(jalan.lng, jalan.lat)) {
            setPesanLokasi(
                "Jalan ini berada di luar wilayah data (Kota Jambi). Peta hanya menampilkan titiknya.",
            );
        } else {
            setPesanLokasi(null);
        }
        setCariTerbuka(false);
        setKataCari(jalan.nama);
    };

    // Daftar hasil ditutup saat klik di luar kotak pencarian, atau saat Escape ditekan.
    useEffect(() => {
        if (!cariTerbuka) return;
        const tutupSaatKlikLuar = (e: MouseEvent) => {
            if (!kontainerCariRef.current?.contains(e.target as Node))
                setCariTerbuka(false);
        };
        document.addEventListener("mousedown", tutupSaatKlikLuar);
        return () =>
            document.removeEventListener("mousedown", tutupSaatKlikLuar);
    }, [cariTerbuka]);

    // Kecamatan dan kelurahan dicocokkan dari GeoJSON lokal, tanpa permintaan ke server.
    const kataCariNormal = kataCari.trim().toLowerCase();
    const kecamatanCocok =
        kataCariNormal.length >= 3
            ? data.kecamatan
                  .filter((f) =>
                      f.properties.NAMOBJ.toLowerCase().includes(
                          kataCariNormal,
                      ),
                  )
                  .slice(0, 8)
            : [];
    const kelurahanCocok =
        kataCariNormal.length >= 3
            ? data.kelurahan
                  .filter((f) =>
                      f.properties.NAMOBJ.toLowerCase().includes(
                          kataCariNormal,
                      ),
                  )
                  .slice(0, 8)
            : [];

    // Jalan dan tempat umum dicari ke Photon (Komoot), dibatasi ke Kota Jambi dengan bbox.
    // Permintaan lama dibatalkan saat pengguna mengetik lagi, dan ditunda 400 ms supaya tidak terlalu sering.
    // Batas 5 detik: jika Photon timeout, hasil jalan dikosongkan dan kecamatan atau kelurahan lokal tetap bisa dipilih.
    useEffect(() => {
        const kata = kataCari.trim();
        if (kata.length < 3) {
            setJalanHasil([]);
            setTempatHasil([]);
            setMencariJalan(false);
            setPesanCari(null);
            return;
        }
        const pengendali = new AbortController();
        const waktu = window.setTimeout(() => {
            setMencariJalan(true);
            setPesanCari(null);
            const batas = window.setTimeout(
                () => pengendali.abort("timeout"),
                BATAS_WAKTU_PHOTON,
            );
            const url = new URL("https://photon.komoot.io/api/");
            url.searchParams.set("q", kata);
            url.searchParams.set("limit", "50");
            url.searchParams.set("lang", "default");
            // Bbox Kota Jambi (barat, selatan, timur, utara), sama dengan batas data peta.
            url.searchParams.set("bbox", "103.5,-1.75,103.75,-1.5");
            // Location bias: hasil di dekat pusat Kota Jambi diutamakan. Hanya hasil Indonesia yang dipakai.
            url.searchParams.set("lat", String(PUSAT_KOTA_JAMBI.lat));
            url.searchParams.set("lon", String(PUSAT_KOTA_JAMBI.lng));
            url.searchParams.set("location_bias_scale", "0.5");
            fetch(url, { signal: pengendali.signal })
                .then((res) => {
                    if (!res.ok) throw new PencarianGagal(`HTTP ${res.status}`);
                    return res.json() as Promise<{ features: PhotonFeature[] }>;
                })
                .then((json) => {
                    // Nama yang sama dari beberapa segmen dianggap satu jalan.
                    // Hanya nama yang mengandung kata pencarian yang dipakai, seperti LIKE '%kata%'.
                    const kataLike = kata.toLowerCase();
                    const jalanUnik = new Map<string, JalanHasil>();
                    const tempatUnik = new Map<string, JalanHasil>();
                    for (const f of json.features) {
                        const {
                            name,
                            type,
                            osm_key,
                            osm_type,
                            osm_id,
                            district,
                            extent,
                            countrycode,
                        } = f.properties;
                        if (!name || countrycode !== "ID") continue;
                        if (!name.toLowerCase().includes(kataLike)) continue;
                        const hasil: JalanHasil = {
                            nama: name,
                            kecamatan: district ?? null,
                            extent: extent ?? null,
                            lng: f.geometry.coordinates[0],
                            lat: f.geometry.coordinates[1],
                            osmId:
                                osm_type && osm_id !== undefined
                                    ? `${osm_type[0].toUpperCase()}${osm_id}`
                                    : null,
                        };
                        if (type === "street" && !jalanUnik.has(name)) {
                            jalanUnik.set(name, hasil);
                        } else if (KATEGORI_TEMPAT.includes(osm_key ?? "")) {
                            if (!tempatUnik.has(name))
                                tempatUnik.set(name, hasil);
                        }
                    }
                    setJalanHasil([...jalanUnik.values()].slice(0, 15));
                    setTempatHasil([...tempatUnik.values()].slice(0, 15));
                    setMencariJalan(false);
                })
                .catch((e: unknown) => {
                    if (
                        pengendali.signal.aborted &&
                        pengendali.signal.reason !== "timeout"
                    )
                        return;
                    setJalanHasil([]);
                    setTempatHasil([]);
                    setMencariJalan(false);
                    setPesanCari(
                        pengendali.signal.reason === "timeout"
                            ? "Pencarian jalan dan tempat sedang lambat. Kecamatan dan kelurahan tetap bisa dicari."
                            : e instanceof PencarianGagal
                              ? "Pencarian jalan sedang tidak tersedia. Coba lagi beberapa saat."
                              : "Tidak dapat terhubung ke layanan pencarian jalan. Periksa koneksi Anda.",
                    );
                })
                .finally(() => window.clearTimeout(batas));
        }, JEDA_KETIK_PHOTON);
        return () => {
            window.clearTimeout(waktu);
            pengendali.abort();
        };
    }, [kataCari]);

    // Dari daftar hasil, kecamatan dan kelurahan dipilih lewat dropdown, dan jalan lewat titiknya.
    const pilihKecamatanCari = (fitur: PetaFeature) => {
        jalanLayerRef.current?.remove();
        jalanLayerRef.current = null;
        setKabkota(fitur.properties.WADMKK);
        setKecamatan(fitur.properties.NAMOBJ);
        setKelurahan("");
        setCariTerbuka(false);
        setKataCari(fitur.properties.NAMOBJ);
    };

    const pilihKelurahanCari = (fitur: PetaFeature) => {
        jalanLayerRef.current?.remove();
        jalanLayerRef.current = null;
        setKabkota(fitur.properties.WADMKK);
        setKecamatan(fitur.properties.WADMKC ?? "");
        setKelurahan(fitur.properties.NAMOBJ);
        setCariTerbuka(false);
        setKataCari(fitur.properties.NAMOBJ);
    };

    // Memilih kab/kota, kecamatan, dan kelurahan sesuai titik, sama seperti memilih dropdown.
    // Mengembalikan false jika titik berada di luar data. Pesan untuk pengguna ditulis pemanggil.
    const pilihWilayahDariTitik = (lng: number, lat: number): boolean => {
        const kec = data.kecamatan.find((f) =>
            titikDalamGeometri(lng, lat, f.geometry),
        );
        if (!kec) return false;
        const kel = data.kelurahan.find(
            (f) =>
                f.properties.WADMKC === kec.properties.NAMOBJ &&
                titikDalamGeometri(lng, lat, f.geometry),
        );
        setKabkota(kec.properties.WADMKK);
        setKecamatan(kec.properties.NAMOBJ);
        setKelurahan(kel?.properties.NAMOBJ ?? "");
        return true;
    };

    // Memindahkan peta ke posisi GPS perangkat. Perlu izin lokasi dan konteks aman (HTTPS atau localhost).
    // Browser terus memperbarui posisi, jadi akurasi bisa membaik. Pemantauan berhenti saat akurasi
    // sudah cukup baik atau setelah batas waktu.
    const lokasiSaya = () => {
        const map = mapInstanceRef.current;
        if (!map) return;
        if (!navigator.geolocation) {
            setPesanLokasi("Perangkat ini tidak mendukung GPS.");
            return;
        }
        hentikanPantauLokasi();
        setMencariLokasi(true);
        setPesanLokasi(null);
        setAkurasiGps(null);
        let posisiPertama = true;

        pantauLokasiRef.current = navigator.geolocation.watchPosition(
            (posisi) => {
                const titik: L.LatLngExpression = [
                    posisi.coords.latitude,
                    posisi.coords.longitude,
                ];
                const akurasi = posisi.coords.accuracy;
                penandaLokasiRef.current?.remove();
                // Radius lingkaran sama dengan akurasi dalam meter. Lingkaran digambar dulu, lalu titik di atasnya.
                const lingkaran = L.circle(titik, {
                    radius: akurasi,
                    color: "#2563eb",
                    weight: 1,
                    fillColor: "#2563eb",
                    fillOpacity: 0.15,
                });
                const titikPusat = L.circleMarker(titik, {
                    radius: 8,
                    color: "#ffffff",
                    weight: 2,
                    fillColor: "#2563eb",
                    fillOpacity: 1,
                });
                penandaLokasiRef.current = L.layerGroup([
                    lingkaran,
                    titikPusat,
                ]).addTo(map);
                setAkurasiGps(Math.round(akurasi));
                setPesanLokasi(null);
                // Wilayah dipilih dari posisi pertama, lalu dipilih ulang saat akurasi sudah cukup baik.
                // Pemantauan berhenti setelah akurasi cukup, jadi pilihan manual tidak ditimpa terus-menerus.
                if (posisiPertama || akurasi <= AKURASI_CUKUP) {
                    const adaDiData = pilihWilayahDariTitik(
                        posisi.coords.longitude,
                        posisi.coords.latitude,
                    );
                    if (!adaDiData) {
                        setPesanLokasi(
                            "Lokasi Anda berada di luar wilayah data (Kota Jambi).",
                        );
                    }
                }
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
                    setPesanLokasi(
                        "Izin lokasi ditolak. Aktifkan izin lokasi di browser.",
                    );
                    return;
                }
                // Posisi belum tersedia bisa berubah dalam hitungan detik, jadi pencarian tetap berjalan
                // sampai batas waktu. Pesan ini menjelaskan penyebab yang paling umum di perangkat.
                setPesanLokasi(
                    "Sinyal lokasi belum tersedia. Pastikan Layanan Lokasi dan Wi-Fi aktif. Pencarian masih berjalan.",
                );
            },
            { enableHighAccuracy: true, maximumAge: 0 },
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
        // Smooth wheel zoom lokal (lib/smooth-wheel-zoom). Scroll bawaan Leaflet dimatikan agar tidak bentrok.
        const map = L.map(mapRef.current, {
            zoomControl: false,
            center: [-1.6, 103.6],
            zoom: 10,
            scrollWheelZoom: false,
            smoothWheelZoom: true,
            smoothSensitivity: 5,
        });
        mapInstanceRef.current = map;
        map.on("zoomend", perbaruiTampilanJalan);
        const perbaruiSkala = () => {
            setZoomPeta(map.getZoom());
            setLintangPeta(map.getCenter().lat);
        };
        // Skala diperbarui selama zoom (termasuk smooth wheel zoom, yang hanya memicu zoom dan move saat berjalan),
        // dan saat peta selesai bergerak. State hanya berubah jika nilainya benar-benar berbeda, jadi render ulang tidak berlebihan.
        map.on("zoom", perbaruiSkala);
        map.on("move", perbaruiSkala);
        map.on("zoomend", perbaruiSkala);
        map.on("moveend", perbaruiSkala);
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

        const animasi = !window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches;

        // Hanya satu tingkat wilayah yang tampil, agar poligon tidak tumpang tindih.
        // Kelurahan terpilih > kecamatan terpilih > kab/kota terpilih.
        const fiturAktif: PetaFeature | undefined = kelurahan
            ? data.kelurahan.find(
                  (f) =>
                      f.properties.WADMKC === kecamatan &&
                      f.properties.NAMOBJ === kelurahan,
              )
            : kecamatan
              ? data.kecamatan.find((f) => f.properties.NAMOBJ === kecamatan)
              : data.kabkota.find((f) => f.properties.NAMOBJ === kabkota);

        // Opasitas slider dipakai sebagai batas atas. Poligon tunggal memakai nilai relatif,
        // supaya tetap lebih transparan daripada poligon unit.
        const gaya = kelurahan
            ? {
                  color: "#0f766e",
                  weight: 3,
                  fillOpacity: opasitasRef.current * 0.6,
                  faktorOpasitas: 0.6,
              }
            : kecamatan
              ? {
                    color: "#2563eb",
                    weight: 3,
                    fillOpacity: opasitasRef.current * 0.6,
                    faktorOpasitas: 0.6,
                }
              : {
                    color: "#1e293b",
                    weight: 2,
                    fillOpacity: opasitasRef.current * 0.2,
                    faktorOpasitas: 0.2,
                };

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
            const urutan = new Map(
                unitBagi.map((f, i) => [f.properties.NAMOBJ, i]),
            );
            const poligon = L.geoJSON(unitBagi as GeoJSON.Feature[], {
                style: (feature) => {
                    const warna = warnaUnit(
                        urutan.get(feature?.properties?.NAMOBJ) ?? 0,
                    );
                    return {
                        color: warna,
                        weight: 2,
                        fillColor: warna,
                        fillOpacity: opasitasRef.current,
                        faktorOpasitas: 1,
                    };
                },
                onEachFeature: (feature, layer) => {
                    const nama = feature.properties.NAMOBJ as string;
                    layer.bindTooltip(nama, { sticky: true });
                    layer.on("mouseover", () => {
                        (layer as L.Path).setStyle({
                            fillOpacity: Math.min(
                                1,
                                opasitasRef.current + 0.35,
                            ),
                            weight: 3,
                        });
                    });
                    layer.on("mouseout", () => {
                        (layer as L.Path).setStyle({
                            fillOpacity: opasitasRef.current,
                            weight: 2,
                        });
                    });
                    // Klik poligon memilih wilayah tersebut, sama seperti memilih dropdown.
                    layer.on("click", () => {
                        const props = feature.properties;
                        if (kecamatan) {
                            setKabkota(props.WADMKK);
                            setKecamatan(props.WADMKC ?? "");
                            setKelurahan(props.NAMOBJ);
                        } else {
                            setKabkota(props.WADMKK);
                            setKecamatan(props.NAMOBJ);
                            setKelurahan("");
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
        const poligon = L.geoJSON(sumber as GeoJSON.Feature[], {
            style: gaya,
        }).addTo(grup);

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

    // Warna dan transparansi garis jalan diterapkan ke garis yang sudah tampil.
    useEffect(() => {
        warnaGarisRef.current = warnaGaris;
        opasitasGarisRef.current = opasitasGaris;
        garisJalanRef.current?.setStyle({
            color: warnaGaris,
            opacity: opasitasGaris,
        });
        // Pin jalan dan tempat ikut warna dan transparansi yang sama dengan garis.
        penandaJalanRef.current?.setIcon(buatIkonPin(warnaGaris));
        penandaJalanRef.current?.setOpacity(opasitasGaris);
    }, [warnaGaris, opasitasGaris]);

    // Transparansi hanya mengubah style poligon yang sudah tampil, tanpa menggambar ulang atau mengubah zoom.
    useEffect(() => {
        opasitasRef.current = opasitas;
        const grup = layerRef.current;
        if (!grup) return;

        grup.eachLayer((layer) => {
            if (layer instanceof L.GeoJSON) {
                layer.eachLayer((sub) => {
                    if (sub instanceof L.Path) {
                        const faktor =
                            (
                                sub.options as L.PathOptions & {
                                    faktorOpasitas?: number;
                                }
                            ).faktorOpasitas ?? 1;
                        sub.setStyle({
                            fillOpacity: Math.min(1, opasitas * faktor),
                        });
                    }
                });
            }
        });
    }, [opasitas]);

    // Baris tabel dibentuk dari data titik yang sudah dimuat, tanpa permintaan baru.
    const barisLpju: BarisTitikPeta[] = titikLpju.map((t) => ({
        id: t.id,
        nama: t.nama_pju ?? t.kode_pju,
        kode: t.kode_pju,
        status: t.status_lampu ?? t.kondisi ?? "-",
        alamat: formatAlamat(t.nama_jalan ?? t.alamat_lokasi, t.rt, t.rw),
        lat: t.lat,
        lng: t.lng,
    }));
    const barisKwh: BarisTitikPeta[] = panelKwh.map((p) => ({
        id: p.id,
        nama: p.nama_panel ?? p.kode_panel,
        kode: p.kode_panel,
        status: LABEL_STATUS_PANEL[p.status_panel] ?? p.status_panel,
        alamat: formatAlamat(p.alamat_lokasi, p.rt, p.rw),
        lat: p.lat,
        lng: p.lng,
    }));

    // Ikon lokasi: peta berpindah ke satu titik dengan zoom 20, lalu daftar ditutup.
    const pindahKeTitik = (lat: number, lng: number) => {
        const map = mapInstanceRef.current;
        if (!map) return;
        map.setView([lat, lng], Math.min(ZOOM_TITIK, map.getMaxZoom()));
    };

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
                <div
                    className={`flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg font-bold shadow-sm ${logoUrl ? "" : "bg-primary text-primary-foreground"}`}
                >
                    {logoUrl ? (
                        <img
                            src={logoUrl}
                            alt=""
                            className="size-8 rounded-lg object-contain"
                        />
                    ) : (
                        <Building className="size-4" aria-hidden="true" />
                    )}
                </div>
            }
            tampilkanIdentitas={!sudahLogin}
            nama={appName || "PERKIM"}
            subjudul="Peta Wilayah Kota Jambi"
            kabkota={kabkota}
            onKabkota={(v) => {
                setKabkota(v);
                setKecamatan("");
                setKelurahan("");
            }}
            daftarKabkota={daftarKabkota}
            kecamatan={kecamatan}
            onKecamatan={(v) => {
                setKecamatan(v === SEMUA_WILAYAH ? "" : v);
                setKelurahan("");
            }}
            daftarKecamatan={daftarKecamatan}
            kelurahan={kelurahan}
            onKelurahan={(v) => setKelurahan(v === SEMUA_WILAYAH ? "" : v)}
            opasitas={opasitas}
            onOpasitas={setOpasitas}
            warnaGaris={warnaGaris}
            onWarnaGaris={setWarnaGaris}
            opasitasGaris={opasitasGaris}
            onOpasitasGaris={setOpasitasGaris}
            daftarKelurahan={daftarKelurahan}
            portalContainer={layarPenuh ? kontainerRef.current : null}
            infrastruktur={
                <PanelInfrastruktur
                    menu={MENU_INFRASTRUKTUR}
                    infraTampil={infraTampil}
                    onInfraTampil={(id, tampil) =>
                        setInfraTampil((daftar) =>
                            tampil
                                ? [...daftar.filter((x) => x !== id), id]
                                : daftar.filter((x) => x !== id),
                        )
                    }
                    menuTerbuka={menuInfraTerbuka}
                    onMenuTerbuka={setMenuInfraTerbuka}
                    tabelAktif={tabelInfraAktif}
                    onTabelAktif={setTabelInfraAktif}
                />
            }
        />
    );

    const petaContent = (
        <div
            ref={kontainerRef}
            className="absolute inset-0 z-0 isolate bg-background"
        >
            {/* Outline fokus hanya untuk container saat navigasi keyboard. Elemen anak (SVG poligon) tidak menampilkan outline saat diklik. */}
            <div
                ref={mapRef}
                className="absolute inset-0 outline-none focus-visible:outline-2 focus-visible:outline-ring [&_*]:!outline-none"
            />
            {filterPeta}
            {tabelInfraAktif && (
                <ModalTabelTitik
                    terbuka={true}
                    onTerbuka={(buka) => {
                        if (!buka) setTabelInfraAktif(null);
                    }}
                    judul={
                        tabelInfraAktif === "kwh" ? "Panel KWH" : "LPJU Jalan"
                    }
                    deskripsi="Menampilkan data titik dari layer infrastruktur"
                    baris={tabelInfraAktif === "kwh" ? barisKwh : barisLpju}
                    onLokasi={(b) => {
                        setTabelInfraAktif(null);
                        pindahKeTitik(b.lat, b.lng);
                    }}
                />
            )}
            {/* Pencarian di tengah atas. Jalan dari Photon, kecamatan dari Photon lalu dicocokkan ke data lokal, dan kelurahan dari data lokal. Lebar dibatasi agar tidak menabrak grup login dan tema di kanan atas. */}
            <div
                ref={kontainerCariRef}
                className="absolute top-3 left-1/2 z-[1000] w-72 max-w-[calc(100%-7.5rem)] -translate-x-1/2"
            >
                <Command
                    shouldFilter={false}
                    className="rounded-md border bg-background shadow-md"
                >
                    <CommandInput
                        value={kataCari}
                        onValueChange={(v) => {
                            setKataCari(v);
                            setCariTerbuka(v.trim().length >= 3);
                        }}
                        onFocus={() =>
                            setCariTerbuka(kataCari.trim().length >= 3)
                        }
                        onKeyDown={(e) => {
                            if (e.key === "Escape") setCariTerbuka(false);
                        }}
                        placeholder="Cari jalan, kecamatan, kelurahan"
                        aria-label="Cari lokasi"
                    />
                    {cariTerbuka && (
                        <CommandList>
                            {mencariJalan && (
                                <p className="px-3 py-2 text-sm text-muted-foreground">
                                    Mencari...
                                </p>
                            )}
                            {pesanCari && (
                                <p
                                    role="alert"
                                    className="px-3 py-2 text-sm text-destructive"
                                >
                                    {pesanCari}
                                </p>
                            )}
                            {!mencariJalan &&
                                !pesanCari &&
                                jalanHasil.length +
                                    tempatHasil.length +
                                    kecamatanCocok.length +
                                    kelurahanCocok.length ===
                                    0 && (
                                    <p className="px-3 py-2 text-sm text-muted-foreground">
                                        Lokasi tidak ditemukan.
                                    </p>
                                )}
                            {jalanHasil.length > 0 && (
                                <CommandGroup heading="Jalan">
                                    {jalanHasil.map((j) => (
                                        <CommandItem
                                            key={`jalan-${j.nama}-${j.lat}-${j.lng}`}
                                            value={`jalan-${j.nama}-${j.lat}-${j.lng}`}
                                            onSelect={() =>
                                                pilihJalan(j, "jalan")
                                            }
                                        >
                                            <span className="truncate">
                                                {j.nama}
                                            </span>
                                            {j.kecamatan && (
                                                <span className="ml-auto truncate text-xs text-muted-foreground">
                                                    {j.kecamatan}
                                                </span>
                                            )}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            )}
                            {tempatHasil.length > 0 && (
                                <CommandGroup heading="Tempat">
                                    {tempatHasil.map((t) => (
                                        <CommandItem
                                            key={`tempat-${t.nama}-${t.lat}-${t.lng}`}
                                            value={`tempat-${t.nama}-${t.lat}-${t.lng}`}
                                            onSelect={() =>
                                                pilihJalan(t, "tempat")
                                            }
                                        >
                                            <span className="truncate">
                                                {t.nama}
                                            </span>
                                            {t.kecamatan && (
                                                <span className="ml-auto truncate text-xs text-muted-foreground">
                                                    {t.kecamatan}
                                                </span>
                                            )}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            )}
                            {kecamatanCocok.length > 0 && (
                                <CommandGroup heading="Kecamatan">
                                    {kecamatanCocok.map((f) => (
                                        <CommandItem
                                            key={`kec-${f.properties.NAMOBJ}`}
                                            value={`kec-${f.properties.NAMOBJ}`}
                                            onSelect={() =>
                                                pilihKecamatanCari(f)
                                            }
                                        >
                                            {f.properties.NAMOBJ}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            )}
                            {kelurahanCocok.length > 0 && (
                                <CommandGroup heading="Kelurahan">
                                    {kelurahanCocok.map((f) => (
                                        <CommandItem
                                            key={`kel-${f.properties.NAMOBJ}-${f.properties.WADMKC}`}
                                            value={`kel-${f.properties.NAMOBJ}-${f.properties.WADMKC}`}
                                            onSelect={() =>
                                                pilihKelurahanCari(f)
                                            }
                                        >
                                            <span className="truncate">
                                                {f.properties.NAMOBJ}
                                            </span>
                                            <span className="ml-auto truncate text-xs text-muted-foreground">
                                                Kec. {f.properties.WADMKC}
                                            </span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            )}
                        </CommandList>
                    )}
                </Command>
            </div>
            <LayerPeta
                basemap={basemap}
                onBasemap={setBasemap}
                geser={panelTerbuka}
            />
            {/* Tumpukan kontrol kanan bawah. Jarak bawah 3rem menyisakan ruang untuk atribusi Leaflet. */}
            <div className="absolute bottom-12 right-3 z-[1000] flex flex-col items-end gap-2">
                {pesanLokasi && (
                    <p
                        role="alert"
                        className="max-w-56 rounded-md bg-background/95 px-3 py-2 text-right text-sm text-destructive shadow-xs"
                    >
                        {pesanLokasi}
                    </p>
                )}
                {akurasiGps !== null && (
                    <p className="max-w-56 rounded-md bg-background/95 px-3 py-2 text-right text-sm text-muted-foreground shadow-xs">
                        Akurasi GPS: ±{akurasiGps} m
                        <span className="block text-xs">
                            Lingkaran biru menunjukkan area perkiraan posisi
                            Anda.
                        </span>
                        {akurasiGps > AKURASI_RENDAH && (
                            <span className="block text-xs text-destructive">
                                Akurasi rendah. Coba di area terbuka untuk
                                sinyal GPS yang lebih baik.
                            </span>
                        )}
                    </p>
                )}
                <div className="flex flex-col overflow-hidden rounded-md border bg-background shadow-md">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={lokasiSaya}
                        disabled={mencariLokasi}
                        aria-label="Lokasi saya"
                        title="Lokasi saya"
                        className="rounded-none"
                    >
                        <LocateFixed
                            aria-hidden="true"
                            className={`size-6 text-blue-600 ${mencariLokasi ? "animate-pulse" : ""}`}
                        />
                    </Button>
                </div>
                <div className="flex flex-col overflow-hidden rounded-md border bg-background shadow-md">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={togglePetaLayarPenuh}
                        aria-label={
                            layarPenuh ? "Keluar layar penuh" : "Layar penuh"
                        }
                        title={
                            layarPenuh ? "Keluar layar penuh" : "Layar penuh"
                        }
                        className="rounded-none"
                    >
                        {layarPenuh ? (
                            <Minimize aria-hidden="true" className="size-6" />
                        ) : (
                            <Maximize aria-hidden="true" className="size-6" />
                        )}
                    </Button>
                </div>
                <div className="flex flex-col overflow-hidden rounded-md border bg-background shadow-md">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => mapInstanceRef.current?.zoomIn()}
                        aria-label="Perbesar"
                        title="Perbesar"
                        className="rounded-none"
                    >
                        <Plus aria-hidden="true" className="size-6" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => mapInstanceRef.current?.zoomOut()}
                        aria-label="Perkecil"
                        title="Perkecil"
                        className="rounded-none border-t"
                    >
                        <Minus aria-hidden="true" className="size-6" />
                    </Button>
                </div>
                {/* Skala rasio dan batang jarak di bawah kontrol zoom. Batang dihitung dari zoom dan lintang tengah peta. */}
                <div className="flex items-stretch overflow-hidden rounded-md border bg-background/95 text-xs text-foreground shadow-md">
                    <span className="flex items-center px-2 py-1 font-medium">
                        {hitungSkala(zoomPeta, lintangPeta).rasio}
                    </span>
                    <span className="w-px bg-border" aria-hidden="true" />
                    <div className="flex items-center gap-1.5 px-2 py-1">
                        <div
                            className="h-2 border-x border-b border-foreground"
                            style={{
                                width: hitungSkala(zoomPeta, lintangPeta)
                                    .panjang,
                            }}
                        />
                        <span>{hitungSkala(zoomPeta, lintangPeta).label}</span>
                    </div>
                </div>
            </div>
            {loading && (
                <p
                    role="status"
                    className="absolute bottom-4 left-4 z-[1000] rounded-md bg-background/95 px-3 py-2 text-sm text-muted-foreground shadow-xs"
                >
                    Memuat data peta...
                </p>
            )}
            {!loading && error && (
                <div
                    role="alert"
                    className="absolute bottom-4 left-4 z-[1000] flex flex-col items-start gap-3 rounded-md bg-background/95 p-3 shadow-xs"
                >
                    <p className="text-sm text-destructive">{error}</p>
                    <Button
                        variant="outline"
                        onClick={muatData}
                        className="min-h-11"
                    >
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
                            <div className="relative flex-1 min-h-[calc(100svh-4rem)]">
                                {petaContent}
                            </div>
                        </SidebarInset>
                    </SidebarProvider>
                </ThemeProvider>
            </>
        );
    }

    return (
        <>
            <Head title="Peta Wilayah" />
            <ThemeProvider defaultTheme="light" storageKey="perkim_theme">
                <div className="relative h-svh overflow-hidden">
                    <div className="absolute inset-0">{petaContent}</div>
                    {/* Login dan tombol mode terang digabung dalam satu grup vertikal di pojok kanan atas. */}
                    <div className="absolute top-3 right-3 z-[1000] flex flex-col overflow-hidden rounded-md border bg-background shadow-md">
                        <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="rounded-none"
                        >
                            <Link
                                href={route("login")}
                                aria-label="Login"
                                title="Login"
                            >
                                <LogIn aria-hidden="true" className="size-6" />
                            </Link>
                        </Button>
                        <Separator />
                        <TombolTema />
                    </div>
                </div>
            </ThemeProvider>
        </>
    );
}
