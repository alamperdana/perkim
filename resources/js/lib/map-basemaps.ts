import L from 'leaflet';

export type BasemapId = 'osm' | 'rbi' | 'dpupr' | 'google-hybrid' | 'google-peta';

export interface BasemapConfig {
    id: BasemapId;
    label: string;
    url: string;
    attribution: string;
    maxZoom: number;
    // Zoom tertinggi yang punya tile di server. Di atas itu, Leaflet memperbesar tile terakhir.
    maxNativeZoom?: number;
    enabled: boolean;
}

export const BASEMAPS: Record<BasemapId, BasemapConfig> = {
    osm: {
        id: 'osm',
        label: 'OSM',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 21,
        maxNativeZoom: 19,
        enabled: true,
    },
    rbi: {
        id: 'rbi',
        label: 'RBI',
        url: 'https://geoservices.big.go.id/rbi/rest/services/BASEMAP/Rupabumi_Indonesia/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Sumber: Badan Informasi Geospasial (BIG)',
        maxZoom: 21,
        enabled: true,
    },
    dpupr: {
        id: 'dpupr',
        label: 'GIS DPUPR',
        url: '[URL_TILE_GIS_DPUPR]',
        attribution: '[ATRIBUSI_GIS_DPUPR]',
        maxZoom: 21,
        enabled: false,
    },
    'google-peta': {
        id: 'google-peta',
        label: 'Peta',
        url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
        attribution: 'Map data &copy; Google',
        maxZoom: 21,
        enabled: true,
    },
    'google-hybrid': {
        id: 'google-hybrid',
        label: 'Hybrid',
        url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
        attribution: 'Map data &copy; Google',
        maxZoom: 21,
        enabled: true,
    },
};

export const DEFAULT_BASEMAP: BasemapId = 'osm';

// Tile tetap di sekitar Kota Jambi (z=10) untuk thumbnail pilihan layer.
const THUMBNAIL_TILE = { z: 10, x: 806, y: 516 };

export function urlThumbnail(config: BasemapConfig): string {
    return config.url
        .replace('{s}', 'a')
        .replace('{z}', String(THUMBNAIL_TILE.z))
        .replace('{x}', String(THUMBNAIL_TILE.x))
        .replace('{y}', String(THUMBNAIL_TILE.y));
}

export function buatLayerBasemap(config: BasemapConfig): L.TileLayer {
    return L.tileLayer(config.url, {
        maxZoom: config.maxZoom,
        maxNativeZoom: config.maxNativeZoom,
        attribution: config.attribution,
    });
}
