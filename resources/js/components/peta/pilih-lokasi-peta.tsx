import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BASEMAPS, buatLayerBasemap } from "@/lib/map-basemaps";

interface PilihLokasiPetaProps {
    lat: number | null;
    lng: number | null;
    // Dipanggil saat pin digeser atau peta diklik. Pemanggil yang mengisi koordinat dan wilayah.
    onChange: (lat: number, lng: number) => void;
    // Lokasi tersimpan sebelum diedit. Bila diisi, peta menandai titik lama dan garis ke pin saat ini.
    lokasiLama?: { lat: number; lng: number } | null;
}

// Pusat Kota Jambi, dipakai bila koordinat belum diisi.
const PUSAT_AWAL: L.LatLngExpression = [-1.6101, 103.6131];

// Basemap default form lokasi: Google Peta.
const BASEMAP_FORM = BASEMAPS["google-peta"];

// Peta kecil untuk memilih koordinat. Pin tetap di tengah peta, yang digeser adalah peta.
// Koordinat diambil dari pusat peta saat pergeseran atau zoom selesai.
export function PilihLokasiPeta({ lat, lng, onChange, lokasiLama }: PilihLokasiPetaProps) {
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    // Garis dari lokasi lama ke pusat peta. Diperbarui setiap peta digeser.
    const garisLamaRef = useRef<L.Polyline | null>(null);
    const penandaLamaRef = useRef<L.CircleMarker | null>(null);
    const lokasiLamaRef = useRef(lokasiLama);
    lokasiLamaRef.current = lokasiLama;
    // Callback disimpan di ref agar peta tidak dibuat ulang saat parent render.
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    // Penanda agar perpindahan yang berasal dari props tidak memicu onChange lagi.
    const sedangPindahDariProps = useRef(false);
    const [mencariLokasi, setMencariLokasi] = useState(false);
    const [pesanLokasi, setPesanLokasi] = useState<string | null>(null);

    // Mengambil posisi GPS sekali, lalu memindahkan peta ke sana. Pin tetap di tengah,
    // jadi moveend mengirim koordinat baru dan wilayah ikut terisi.
    const lokasiSaya = () => {
        const map = mapInstanceRef.current;
        if (!map) return;
        if (!navigator.geolocation) {
            setPesanLokasi("Perangkat ini tidak mendukung GPS.");
            return;
        }
        setMencariLokasi(true);
        setPesanLokasi(null);
        navigator.geolocation.getCurrentPosition(
            (posisi) => {
                setMencariLokasi(false);
                map.setView([posisi.coords.latitude, posisi.coords.longitude], 18);
            },
            (galat) => {
                setMencariLokasi(false);
                setPesanLokasi(
                    galat.code === galat.PERMISSION_DENIED
                        ? "Izin lokasi ditolak. Aktifkan izin lokasi di browser."
                        : "Lokasi belum bisa diambil. Pastikan Layanan Lokasi dan Wi-Fi aktif.",
                );
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
        );
    };

    useEffect(() => {
        if (!mapRef.current) return;
        const adaKoordinat = lat !== null && lng !== null;
        const map = L.map(mapRef.current, {
            center: adaKoordinat ? [lat, lng] : PUSAT_AWAL,
            zoom: adaKoordinat ? 16 : 12,
            maxZoom: BASEMAP_FORM.maxZoom,
        });
        buatLayerBasemap(BASEMAP_FORM).addTo(map);

        const kirimPusat = () => {
            if (sedangPindahDariProps.current) return;
            const pusat = map.getCenter();
            onChangeRef.current(pusat.lat, pusat.lng);
        };
        map.on("moveend", kirimPusat);

        // Garis lokasi lama ikut bergerak mengikuti pin selama peta digeser.
        const gambarGarisLama = () => {
            const garis = garisLamaRef.current;
            const lama = lokasiLamaRef.current;
            if (!garis || !lama) return;
            garis.setLatLngs([L.latLng(lama.lat, lama.lng), map.getCenter()]);
        };
        map.on("move", gambarGarisLama);

        mapInstanceRef.current = map;
        // Ukuran dialog bisa berubah setelah peta dibuat, jadi ukuran diperbarui sekali.
        const sisa = window.setTimeout(() => map.invalidateSize(), 200);
        return () => {
            window.clearTimeout(sisa);
            map.remove();
            mapInstanceRef.current = null;
        };
    }, []);

    // Penanda dan garis lokasi lama digambar ulang saat data berubah. Lokasi lama tidak ikut bergerak.
    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map) return;
        penandaLamaRef.current?.remove();
        garisLamaRef.current?.remove();
        penandaLamaRef.current = null;
        garisLamaRef.current = null;
        if (!lokasiLama) return;
        const titikLama = L.latLng(lokasiLama.lat, lokasiLama.lng);
        penandaLamaRef.current = L.circleMarker(titikLama, {
            radius: 7,
            color: "#ffffff",
            weight: 2,
            fillColor: "#64748b",
            fillOpacity: 1,
        })
            .bindTooltip("Lokasi sebelumnya")
            .addTo(map);
        garisLamaRef.current = L.polyline([titikLama, map.getCenter()], {
            color: "#64748b",
            weight: 2,
            dashArray: "6 6",
        }).addTo(map);
    }, [lokasiLama?.lat, lokasiLama?.lng]);

    // Koordinat yang diisi dari luar (misalnya saat mengedit data) memindahkan peta ke posisi itu.
    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map || lat === null || lng === null) return;
        const posisi = L.latLng(lat, lng);
        if (map.getCenter().equals(posisi, 0.0000001)) return;
        sedangPindahDariProps.current = true;
        map.setView(posisi, map.getZoom(), { animate: false });
        sedangPindahDariProps.current = false;
    }, [lat, lng]);

    return (
        <div className="relative h-64 w-full overflow-hidden rounded-md border">
            <div ref={mapRef} className="h-full w-full" />
            <div className="absolute right-2 top-2 z-[400] flex flex-col items-end gap-1">
                <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="gap-1.5 shadow-sm"
                    onClick={lokasiSaya}
                    disabled={mencariLokasi}
                >
                    {mencariLokasi ? <Loader2 className="size-4 animate-spin" /> : <LocateFixed className="size-4" />}
                    <span>Lokasi saya</span>
                </Button>
                {pesanLokasi && (
                    <p className="max-w-56 rounded bg-background/90 px-2 py-1 text-xs text-destructive shadow-sm">{pesanLokasi}</p>
                )}
            </div>
            {/* Pin tetap di tengah. Ujung bawah ikon tepat di pusat peta. */}
            <div className="pointer-events-none absolute left-1/2 top-1/2 z-[400] -translate-x-1/2 -translate-y-full">
                {/* viewBox dimulai dari -2 agar stroke tidak terpotong. Ujung pin (y=36) berada di tepi bawah SVG, dan x=14 di tengah. */}
                <svg
                    width="32"
                    height="38"
                    viewBox="-2 -2 32 38"
                    className="block overflow-visible"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                >
                    <path
                        d="M14 0C6.27 0 0 6.27 0 14c0 9.8 14 22 14 22s14-12.2 14-22C28 6.27 21.73 0 14 0z"
                        fill="#dc2626"
                        stroke="#ffffff"
                        strokeWidth="2"
                    />
                    <circle cx="14" cy="14" r="5" fill="#ffffff" />
                </svg>
            </div>
        </div>
    );
}
