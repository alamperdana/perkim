import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { BASEMAPS, BasemapId, urlThumbnail } from "@/lib/map-basemaps";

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
    // Saat fullscreen, opsi dropdown harus dirender di dalam elemen fullscreen.
    portalContainer?: HTMLElement | null;
}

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
    portalContainer,
}: PanelFilterProps) {
    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="kabkota">Kabupaten / Kota</Label>
                <Select value={kabkota} onValueChange={onKabkota} disabled={daftarKabkota.length === 0}>
                    <SelectTrigger id="kabkota" className="h-9 w-full">
                        <SelectValue placeholder="Pilih kabupaten/kota" />
                    </SelectTrigger>
                    <SelectContent container={portalContainer}>
                        {daftarKabkota.map((nama) => (
                            <SelectItem key={nama} value={nama}>
                                {nama}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="kecamatan">Kecamatan</Label>
                <Select value={kecamatan} onValueChange={onKecamatan} disabled={daftarKecamatan.length === 0}>
                    <SelectTrigger id="kecamatan" className="h-9 w-full">
                        <SelectValue placeholder="Pilih kecamatan" />
                    </SelectTrigger>
                    <SelectContent container={portalContainer}>
                        <SelectItem value={SEMUA_WILAYAH}>Semua kecamatan</SelectItem>
                        {daftarKecamatan.map((nama) => (
                            <SelectItem key={nama} value={nama}>
                                {nama}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="kelurahan">Kelurahan</Label>
                <Select
                    value={kelurahan}
                    onValueChange={onKelurahan}
                    disabled={!kecamatan || daftarKelurahan.length === 0}
                >
                    <SelectTrigger id="kelurahan" className="h-9 w-full">
                        <SelectValue placeholder="Pilih kecamatan dulu" />
                    </SelectTrigger>
                    <SelectContent container={portalContainer}>
                        <SelectItem value={SEMUA_WILAYAH}>Semua kelurahan</SelectItem>
                        {daftarKelurahan.map((nama) => (
                            <SelectItem key={nama} value={nama}>
                                {nama}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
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
    const basemapAktif = Object.values(BASEMAPS).filter((b) => b.enabled);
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
                className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md border-2 border-primary bg-muted shadow-md"
            >
                <img src={urlThumbnail(layerAktif)} alt="" className="size-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 bg-black/60 px-0.5 text-[10px] font-medium leading-4 text-white">
                    {layerAktif.label}
                </span>
            </button>

            {terbuka && (
                <div role="radiogroup" aria-label="Pilih layer peta" className="flex flex-col-reverse gap-1.5">
                    {basemapAktif.map((b) => {
                        const aktif = b.id === basemap;
                        return (
                            <button
                                key={b.id}
                                type="button"
                                role="radio"
                                aria-checked={aktif}
                                aria-label={`Layer peta: ${b.label}`}
                                onClick={() => pilih(b.id)}
                                className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-md border-2 bg-muted transition-colors ${
                                    aktif ? "border-primary" : "border-transparent hover:border-muted-foreground/40"
                                }`}
                            >
                                <img src={urlThumbnail(b)} alt="" className="size-full object-cover" />
                                <span className="absolute inset-x-0 bottom-0 bg-black/60 px-0.5 text-[10px] font-medium leading-4 text-white">
                                    {b.label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

interface PanelPetaProps extends PanelFilterProps {
    terbuka: boolean;
    onTerbuka: (terbuka: boolean) => void;
    logo: ReactNode;
    nama: string;
    subjudul: string;
    // Tombol tambahan di bawah filter, misalnya Login untuk tamu.
    aksi?: ReactNode;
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
    aksi,
    tampilkanIdentitas = true,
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
                    <PanelFilter {...filter} />
                    {aksi && <div className="mt-auto">{aksi}</div>}
                </aside>
            )}
            <button
                type="button"
                onClick={() => onTerbuka(!terbuka)}
                aria-label={terbuka ? "Tutup panel peta" : "Buka panel peta"}
                aria-expanded={terbuka}
                title={terbuka ? "Tutup panel peta" : "Buka panel peta"}
                className={`absolute top-1/2 z-[1000] flex h-16 w-4 -translate-y-1/2 items-center justify-center rounded-r-md border border-l-0 bg-background text-muted-foreground shadow-md transition-[left] duration-200 hover:bg-accent hover:text-accent-foreground ${
                    terbuka ? "left-[min(18rem,85vw)]" : "left-0"
                }`}
            >
                {terbuka ? <ChevronLeft className="size-3.5" aria-hidden="true" /> : <ChevronRight className="size-3.5" aria-hidden="true" />}
            </button>
        </>
    );
}
