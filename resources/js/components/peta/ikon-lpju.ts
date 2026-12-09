import L from "leaflet";

// Penanda panel KWH: kotak membulat berisi ikon petir, berbeda bentuk dari dot PJU.
const WARNA_PANEL: Record<string, string> = {
    normal: "#16a34a",
    gangguan: "#f59e0b",
    rusak: "#dc2626",
};

export function buatIkonPanelKwh(status: string): L.DivIcon {
    const warna = WARNA_PANEL[status] ?? "#64748b";
    return L.divIcon({
        className: "panel-kwh",
        html: `<span style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:6px;background:${warna};border:2px solid #ffffff;box-shadow:0 0 0 1px rgba(0,0,0,0.35);"><svg width="14" height="14" viewBox="0 0 24 24" fill="#ffffff" xmlns="http://www.w3.org/2000/svg"><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/></svg></span>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
    });
}

// Warna dot saat status lampu belum diisi atau tidak dikenal.
const WARNA_DEFAULT = "#64748b";

// Penanda LPJU berbentuk dot berwarna sesuai status lampu (warna_marker_hex dari database).
export function buatIkonDotLpju(warna: string | null): L.DivIcon {
    return L.divIcon({
        className: "dot-lpju",
        html: `<span style="display:block;width:14px;height:14px;border-radius:9999px;background:${warna ?? WARNA_DEFAULT};border:2px solid #ffffff;box-shadow:0 0 0 1px rgba(0,0,0,0.35);"></span>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
    });
}
