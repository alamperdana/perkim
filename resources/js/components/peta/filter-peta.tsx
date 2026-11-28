import { ChevronUp, Layers, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { BASEMAPS, BasemapId } from '@/lib/map-basemaps';

interface FilterPetaProps {
    basemap: BasemapId;
    onBasemap: (id: BasemapId) => void;
    kabkota: string;
    onKabkota: (nama: string) => void;
    daftarKabkota: string[];
    kecamatan: string;
    onKecamatan: (nama: string) => void;
    daftarKecamatan: string[];
    kelurahan: string;
    onKelurahan: (nama: string) => void;
    daftarKelurahan: string[];
    filterTerbuka: boolean;
    onFilterTerbuka: (terbuka: boolean) => void;
    layerTerbuka: boolean;
    onLayerTerbuka: (terbuka: boolean) => void;
    // Saat fullscreen, opsi dropdown harus dirender di dalam elemen fullscreen.
    portalContainer?: HTMLElement | null;
}

// Tumpukan panel kiri atas: panel filter, lalu panel layer di bawahnya.
// Keduanya bisa diminimize. Saat satu dibuka, panel lain bergeser ke bawah.
export function FilterPeta({
    basemap,
    onBasemap,
    kabkota,
    onKabkota,
    daftarKabkota,
    kecamatan,
    onKecamatan,
    daftarKecamatan,
    kelurahan,
    onKelurahan,
    daftarKelurahan,
    filterTerbuka,
    onFilterTerbuka,
    layerTerbuka,
    onLayerTerbuka,
    portalContainer,
}: FilterPetaProps) {
    const basemapAktif = Object.values(BASEMAPS).filter((b) => b.enabled);

    return (
        <div className="absolute left-3 top-3 z-[1000] flex max-w-[calc(100%-1.5rem)] flex-col items-start gap-2">
            {filterTerbuka ? (
                <section
                    aria-label="Filter peta"
                    className="flex w-[min(calc(100vw-1.5rem),56rem)] flex-col gap-3 rounded-md border bg-background p-3 shadow-md md:flex-row md:items-end"
                >
                    <div className="flex flex-col gap-1.5 md:w-56">
                        <Label htmlFor="kabkota">Kabupaten / Kota</Label>
                        <Select
                            value={kabkota}
                            onValueChange={onKabkota}
                            disabled={daftarKabkota.length === 0}
                        >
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
                        <Select
                            value={kecamatan}
                            onValueChange={onKecamatan}
                            disabled={daftarKecamatan.length === 0}
                        >
                            <SelectTrigger id="kecamatan" className="h-9 w-full">
                                <SelectValue placeholder="Pilih kecamatan" />
                            </SelectTrigger>
                            <SelectContent container={portalContainer}>
                                {daftarKecamatan.map((nama) => (
                                    <SelectItem key={nama} value={nama}>
                                        {nama}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex flex-col gap-1.5 md:w-56">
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
                                {daftarKelurahan.map((nama) => (
                                    <SelectItem key={nama} value={nama}>
                                        {nama}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onFilterTerbuka(false)}
                        aria-expanded={true}
                        className="min-h-9 shrink-0 gap-2 md:ml-auto"
                    >
                        <ChevronUp className="size-4" aria-hidden="true" />
                        Minimize
                    </Button>
                </section>
            ) : (
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onFilterTerbuka(true)}
                    aria-expanded={false}
                    className="min-h-9 gap-2 bg-background shadow-md"
                >
                    <SlidersHorizontal className="size-4" aria-hidden="true" />
                    Filter peta
                </Button>
            )}

            {layerTerbuka ? (
                <section
                    aria-label="Layer peta"
                    className="flex w-[min(calc(100vw-1.5rem),20rem)] flex-col gap-3 rounded-md border bg-background p-3 shadow-md"
                >
                    <div className="flex flex-col gap-1.5">
                        <Label>Layer peta</Label>
                        <div role="radiogroup" aria-label="Pilih layer peta" className="grid gap-1">
                            {basemapAktif.map((b) => {
                                const aktif = b.id === basemap;
                                return (
                                    <button
                                        key={b.id}
                                        type="button"
                                        role="radio"
                                        aria-checked={aktif}
                                        onClick={() => onBasemap(b.id)}
                                        className={`min-h-9 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                                            aktif
                                                ? 'bg-primary text-primary-foreground'
                                                : 'hover:bg-accent hover:text-accent-foreground'
                                        }`}
                                    >
                                        {b.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onLayerTerbuka(false)}
                        aria-expanded={true}
                        className="min-h-9 gap-2 self-start"
                    >
                        <ChevronUp className="size-4" aria-hidden="true" />
                        Minimize
                    </Button>
                </section>
            ) : (
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onLayerTerbuka(true)}
                    aria-expanded={false}
                    className="min-h-9 gap-2 bg-background shadow-md"
                >
                    <Layers className="size-4" aria-hidden="true" />
                    Layer peta
                </Button>
            )}
        </div>
    );
}
