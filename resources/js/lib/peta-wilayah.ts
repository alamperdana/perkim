// Data wilayah dari endpoint peta.data. Dipakai bersama oleh peta dan form lokasi.
export interface WilayahProperties {
    id: number;
    level: "kabkota" | "kecamatan" | "kelurahan";
    NAMOBJ: string;
    KDCPUM: string | null;
    KDEPUM: string | null;
    WADMKC: string | null;
    WADMKK: string;
    lat: number;
    lng: number;
}

export interface WilayahFeature {
    type: "Feature";
    properties: WilayahProperties;
    geometry: GeoJSON.Geometry;
}

export interface HasilWilayah {
    kabkota: string;
    kecamatan: string;
    kelurahan: string;
    // ID baris peta_wilayah level kelurahan, atau null bila titik di luar data.
    wilayahId: number | null;
}

// Uji titik dalam poligon (ray casting) untuk satu ring koordinat [lng, lat].
export function ringMengandungTitik(ring: number[][], lng: number, lat: number): boolean {
    let dalam = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
            dalam = !dalam;
        }
    }
    return dalam;
}

// Titik dianggap di dalam jika berada di dalam ring luar dan tidak berada di dalam lubang.
export function titikDalamGeometri(lng: number, lat: number, geometri: GeoJSON.Geometry): boolean {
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

export interface DataWilayah {
    kabkota: WilayahFeature[];
    kecamatan: WilayahFeature[];
    kelurahan: WilayahFeature[];
}

// Data wilayah dimuat sekali dan dipakai ulang oleh semua form yang membuka dialog.
let cacheWilayah: Promise<DataWilayah> | null = null;

export function muatDataWilayah(): Promise<DataWilayah> {
    cacheWilayah ??= fetch(route('peta.data'), { headers: { Accept: 'application/json' } })
        .then((res) => {
            if (!res.ok) throw new Error('Gagal memuat data wilayah');
            return res.json() as Promise<WilayahFeature[]>;
        })
        .then((fitur) => ({
            kabkota: fitur.filter((f) => f.properties.level === 'kabkota'),
            kecamatan: fitur.filter((f) => f.properties.level === 'kecamatan'),
            kelurahan: fitur.filter((f) => f.properties.level === 'kelurahan'),
        }))
        .catch((err) => {
            cacheWilayah = null;
            throw err;
        });
    return cacheWilayah;
}

// Mencari kabkota, kecamatan, dan kelurahan dari satu titik. Kelurahan dicari di dalam kecamatan yang cocok.
export function cariWilayahDariTitik(
    lng: number,
    lat: number,
    fitur: { kabkota: WilayahFeature[]; kecamatan: WilayahFeature[]; kelurahan: WilayahFeature[] },
): HasilWilayah | null {
    const kec = fitur.kecamatan.find((f) => titikDalamGeometri(lng, lat, f.geometry));
    if (!kec) return null;
    const kel = fitur.kelurahan.find(
        (f) => f.properties.WADMKC === kec.properties.NAMOBJ && titikDalamGeometri(lng, lat, f.geometry),
    );
    return {
        kabkota: kec.properties.WADMKK,
        kecamatan: kec.properties.NAMOBJ,
        kelurahan: kel?.properties.NAMOBJ ?? "",
        wilayahId: kel?.properties.id ?? null,
    };
}
