import L from 'leaflet';

export type BasemapId = 'osm' | 'dpupr' | 'google-satelit' | 'google-peta';

export interface BasemapConfig {
    id: BasemapId;
    label: string;
    url: string;
    attribution: string;
    maxZoom: number;
    enabled: boolean;
}

export const BASEMAPS: Record<BasemapId, BasemapConfig> = {
    osm: {
        id: 'osm',
        label: 'OpenStreetMap',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
        enabled: true,
    },
    dpupr: {
        id: 'dpupr',
        label: 'GIS DPUPR',
        url: '[URL_TILE_GIS_DPUPR]',
        attribution: '[ATRIBUSI_GIS_DPUPR]',
        maxZoom: 19,
        enabled: false,
    },
    'google-peta': {
        id: 'google-peta',
        label: 'Google Peta',
        url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
        attribution: 'Map data &copy; Google',
        maxZoom: 21,
        enabled: true,
    },
    'google-satelit': {
        id: 'google-satelit',
        label: 'Google Satelit',
        url: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
        attribution: 'Map data &copy; Google',
        maxZoom: 21,
        enabled: true,
    },
};

export const DEFAULT_BASEMAP: BasemapId = 'osm';

export function buatLayerBasemap(config: BasemapConfig): L.TileLayer {
    return L.tileLayer(config.url, {
        maxZoom: config.maxZoom,
        attribution: config.attribution,
    });
}
