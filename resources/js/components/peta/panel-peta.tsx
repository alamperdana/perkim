import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, EllipsisVertical, MapPin, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Combobox } from "@/components/ui/combobox";
import { BASEMAPS, BasemapId, urlThumbnail } from "@/lib/map-basemaps";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Nilai sentinel untuk opsi "semua" di dropdown kecamatan dan kelurahan.
// Dipakai untuk kembali ke tingkat wilayah di atasnya tanpa refresh.
export const SEMUA_WILAYAH = "__semua__";

interface PanelFilterProps {
    kabkota: string;
    onKabkota: (nama: string) => void;
    daftarKabkota: string[];
    kecamatan: string;
    onKecamatan: (nama: string) => void;
    daftarKecamatan: string[];
    kelurahan: string;
    onKelurahan: (nama: string) => void;
    daftarKelurahan: string[];
    opasitas: number;
    onOpasitas: (nilai: number) => void;
    // Warna dan transparansi garis jalan hasil pencarian.
    warnaGaris: string;
    onWarnaGaris: (warna: string) => void;
    opasitasGaris: number;
    onOpasitasGaris: (nilai: number) => void;
    // Saat fullscreen, opsi dropdown harus dirender di dalam elemen fullscreen.
    portalContainer?: HTMLElement | null;
}

// Pilihan warna garis jalan. Nilai dipakai langsung sebagai warna CSS dan warna garis Leaflet.
export const PILIHAN_WARNA_GARIS = [
    { nilai: '#dc2626', label: 'Merah' },
    { nilai: '#2563eb', label: 'Biru' },
    { nilai: '#16a34a', label: 'Hijau' },
    { nilai: '#eab308', label: 'Kuning' },
    { nilai: '#1e293b', label: 'Hitam' },
] as const;

// Isi panel kiri: filter wilayah dan transparansi, lalu pembatas, lalu pilihan layer.
export function PanelFilter({
    kabkota,
    onKabkota,
    daftarKabkota,
    kecamatan,
    onKecamatan,
    daftarKecamatan,
    kelurahan,
    onKelurahan,
    daftarKelurahan,
    opasitas,
    onOpasitas,
    warnaGaris,
    onWarnaGaris,
    opasitasGaris,
    onOpasitasGaris,
    portalContainer,
}: PanelFilterProps) {
    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="kabkota">Kabupaten / Kota</Label>
                <Combobox
                    id="kabkota"
                    value={kabkota}
                    onValueChange={onKabkota}
                    disabled={daftarKabkota.length === 0}
                    placeholder="Pilih kabupaten/kota"
                    searchPlaceholder="Cari kabupaten/kota..."
                    emptyText="Kabupaten/kota tidak ditemukan."
                    options={daftarKabkota.map((nama) => ({ value: nama, label: nama }))}
                    portalContainer={portalContainer}
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="kecamatan">Kecamatan</Label>
                <Combobox
                    id="kecamatan"
                    value={kecamatan}
                    onValueChange={onKecamatan}
                    disabled={daftarKecamatan.length === 0}
                    placeholder="Pilih kecamatan"
                    searchPlaceholder="Cari kecamatan..."
                    emptyText="Kecamatan tidak ditemukan."
                    options={[
                        { value: SEMUA_WILAYAH, label: "Semua kecamatan" },
                        ...daftarKecamatan.map((nama) => ({ value: nama, label: nama })),
                    ]}
                    portalContainer={portalContainer}
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="kelurahan">Kelurahan</Label>
                <Combobox
                    id="kelurahan"
                    value={kelurahan}
                    onValueChange={onKelurahan}
                    disabled={!kecamatan || daftarKelurahan.length === 0}
                    placeholder="Pilih kecamatan dulu"
                    searchPlaceholder="Cari kelurahan..."
                    emptyText="Kelurahan tidak ditemukan."
                    options={[
                        { value: SEMUA_WILAYAH, label: "Semua kelurahan" },
                        ...daftarKelurahan.map((nama) => ({ value: nama, label: nama })),
                    ]}
                    portalContainer={portalContainer}
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="opasitas">Transparansi poligon ({Math.round(opasitas * 100)}%)</Label>
                <input
                    id="opasitas"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(opasitas * 100)}
                    onChange={(e) => onOpasitas(Number(e.target.value) / 100)}
                    className="h-9 w-full cursor-pointer accent-primary"
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <Label>Warna tempat dan jalan</Label>
                <div className="flex items-center gap-2" role="radiogroup" aria-label="Warna tempat dan jalan">
                    {PILIHAN_WARNA_GARIS.map((pilihan) => (
                        <button
                            key={pilihan.nilai}
                            type="button"
                            role="radio"
                            aria-checked={warnaGaris === pilihan.nilai}
                            aria-label={pilihan.label}
                            title={pilihan.label}
                            onClick={() => onWarnaGaris(pilihan.nilai)}
                            className={`size-7 rounded-full border-2 ${warnaGaris === pilihan.nilai ? 'border-foreground ring-2 ring-ring' : 'border-background'}`}
                            style={{ backgroundColor: pilihan.nilai }}
                        />
                    ))}
                </div>
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="opasitas-garis">Transparansi tempat dan jalan ({Math.round(opasitasGaris * 100)}%)</Label>
                <input
                    id="opasitas-garis"
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={Math.round(opasitasGaris * 100)}
                    onChange={(e) => onOpasitasGaris(Number(e.target.value) / 100)}
                    className="h-9 w-full cursor-pointer accent-primary"
                />
            </div>

        </div>
    );
}

// Satu menu kategori infrastruktur di tab Infrastruktur. Menu baru cukup ditambah ke daftar ini.
export interface MenuInfrastruktur {
    id: string;
    label: string;
}

interface PanelInfrastrukturProps {
    menu: MenuInfrastruktur[];
    // Menu yang icon-nya tampil di peta, diatur checkbox.
    infraTampil: string[];
    onInfraTampil: (id: string, tampil: boolean) => void;
    // Menu yang titik tiganya sedang dibuka, sehingga tombol Tabel tampil.
    menuTerbuka: string | null;
    onMenuTerbuka: (id: string | null) => void;
    // Menu yang tabelnya sedang tampil.
    tabelAktif: string | null;
    onTabelAktif: (id: string | null) => void;
}

// Tiap menu adalah satu kelompok: baris checkbox dan nama, lalu tombol Tabel selebar kelompok.
export function PanelInfrastruktur({
    menu,
    infraTampil,
    onInfraTampil,
    menuTerbuka,
    onMenuTerbuka,
    tabelAktif,
    onTabelAktif,
}: PanelInfrastrukturProps) {
    return (
        <div className="flex flex-col gap-2">
            {menu.map((item) => (
                <div
                    key={item.id}
                    className="flex flex-col gap-2 rounded-md border p-2"
                >
                    <div className="flex items-center gap-3">
                        <Checkbox
                            id={`infra-${item.id}`}
                            checked={infraTampil.includes(item.id)}
                            onCheckedChange={(centang) =>
                                onInfraTampil(item.id, centang === true)
                            }
                        />
                        <Label
                            htmlFor={`infra-${item.id}`}
                            className="flex-1 cursor-pointer text-sm font-medium text-foreground"
                        >
                            {item.label}
                        </Label>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onMenuTerbuka(menuTerbuka === item.id ? null : item.id)}
                            aria-label={`Aksi ${item.label}`}
                            aria-expanded={menuTerbuka === item.id}
                            title={`Aksi ${item.label}`}
                        >
                            <EllipsisVertical aria-hidden="true" />
                        </Button>
                    </div>
                    {menuTerbuka === item.id && (
                        <Button
                            variant="outline"
                            className="min-h-11 w-full"
                            onClick={() => {
                                onTabelAktif(tabelAktif === item.id ? null : item.id);
                                onMenuTerbuka(null);
                            }}
                        >
                            <Table2 aria-hidden="true" />
                            Tabel
                        </Button>
                    )}
                </div>
            ))}
        </div>
    );
}

interface LayerPetaProps {
    basemap: BasemapId;
    onBasemap: (id: BasemapId) => void;
    geser: boolean;
}

// Pilihan layer peta, melayang di pojok kiri bawah peta. Digeser ke kanan saat panel kiri terbuka.
// Default hanya menampilkan thumbnail layer yang aktif. Daftar lengkap terbuka saat thumbnail itu diklik,
// dan tertutup lagi setelah memilih layer.
export function LayerPeta({ basemap, onBasemap, geser }: LayerPetaProps) {
    const [terbuka, setTerbuka] = useState(false);
    // Layer yang sedang aktif sudah tampil sebagai thumbnail, jadi tidak diulang di daftar pilihan.
    const basemapLain = Object.values(BASEMAPS).filter((b) => b.enabled && b.id !== basemap);
    const layerAktif = BASEMAPS[basemap];

    const pilih = (id: BasemapId) => {
        onBasemap(id);
        setTerbuka(false);
    };

    return (
        <div
            className={`absolute bottom-3 z-[1000] flex flex-col-reverse items-start gap-1.5 transition-[left] duration-200 ${
                geser ? "left-[18.75rem]" : "left-3"
            }`}
        >
            {/* Thumbnail layer aktif selalu terlihat. Saat diklik, daftar layer terbuka ke atas dari posisi ini. */}
            <button
                type="button"
                onClick={() => setTerbuka((t) => !t)}
                aria-label={`Ganti layer peta, sekarang: ${layerAktif.label}`}
                aria-expanded={terbuka}
                title="Ganti layer peta"
                className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md border-2 border-primary bg-muted shadow-md"
            >
                <img src={urlThumbnail(layerAktif)} alt="" className="size-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 bg-black/60 px-0.5 text-[10px] font-medium leading-4 text-white">
                    {layerAktif.label}
                </span>
            </button>

            {terbuka && (
                <div role="group" aria-label="Pilih layer peta" className="flex flex-col-reverse gap-1.5">
                    {basemapLain.map((b) => (
                        <button
                            key={b.id}
                            type="button"
                            aria-label={`Ganti ke layer peta: ${b.label}`}
                            onClick={() => pilih(b.id)}
                            className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md border-2 border-transparent bg-muted transition-colors hover:border-muted-foreground/40"
                        >
                            <img src={urlThumbnail(b)} alt="" className="size-full object-cover" />
                            <span className="absolute inset-x-0 bottom-0 bg-black/60 px-0.5 text-[10px] font-medium leading-4 text-white">
                                {b.label}
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

interface PanelPetaProps extends PanelFilterProps {
    // Isi tab Infrastruktur, disusun di halaman peta.
    infrastruktur: ReactNode;
    terbuka: boolean;
    onTerbuka: (terbuka: boolean) => void;
    logo: ReactNode;
    nama: string;
    subjudul: string;
    // Saat false, logo dan nama aplikasi tidak tampil di panel. Dipakai saat login, karena sidebar template sudah menampilkannya.
    tampilkanIdentitas?: boolean;
}

// Panel kiri dan satu tombol buka/tutup di tepi tengah. Tombol selalu menempel di tepi kanan panel
// saat terbuka, dan di tepi kiri peta saat tertutup. Lebar panel w-72 (18rem), dibatasi 85vw.
export function PanelPeta({
    terbuka,
    onTerbuka,
    logo,
    nama,
    subjudul,
    tampilkanIdentitas = true,
    infrastruktur,
    ...filter
}: PanelPetaProps) {
    return (
        <>
            {terbuka && (
                <aside
                    aria-label="Panel peta"
                    className="absolute inset-y-0 left-0 z-[1000] flex w-72 max-w-[85vw] flex-col gap-4 overflow-y-auto border-r bg-background p-4 shadow-md"
                >
                    {tampilkanIdentitas && (
                        <>
                            <div className="flex items-center gap-3">
                                {logo}
                                <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-bold tracking-tight text-foreground">{nama}</span>
                                    <span className="truncate text-[11px] text-muted-foreground">{subjudul}</span>
                                </div>
                            </div>
                            <Separator />
                        </>
                    )}
                    <Tabs defaultValue="infrastruktur">
                        <TabsList className="w-full">
                            <TabsTrigger value="infrastruktur">Infrastruktur</TabsTrigger>
                            <TabsTrigger value="wilayah">Filter Wilayah</TabsTrigger>
                        </TabsList>
                        <TabsContent value="infrastruktur" className="pt-2">
                            {infrastruktur}
                        </TabsContent>
                        <TabsContent value="wilayah" className="pt-2">
                            <PanelFilter {...filter} />
                        </TabsContent>
                    </Tabs>
                </aside>
            )}
            <button
                type="button"
                onClick={() => onTerbuka(!terbuka)}
                aria-label={terbuka ? "Tutup panel peta" : "Buka panel peta"}
                aria-expanded={terbuka}
                title={terbuka ? "Tutup panel peta" : "Buka panel peta"}
                className={`absolute top-1/2 z-[1000] flex h-12 w-6 -translate-y-1/2 items-center justify-center rounded-r-md border border-l-0 bg-background text-muted-foreground shadow-md transition-[left] duration-200 hover:bg-accent hover:text-accent-foreground ${
                    terbuka ? "left-[min(18rem,85vw)]" : "left-0"
                }`}
            >
                {terbuka ? <ChevronLeft className="size-4" aria-hidden="true" /> : <ChevronRight className="size-4" aria-hidden="true" />}
            </button>
        </>
    );
}
