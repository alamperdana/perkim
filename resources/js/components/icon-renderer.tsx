import React from 'react';
import { DynamicIcon, type IconName } from 'lucide-react/dynamic';
import { Layers } from 'lucide-react';

// Alias untuk nama lama yang sudah tersimpan di database. Nama lucide yang
// berbeda dipetakan di sini agar data lama tetap tampil sama.
const aliasMap: Record<string, IconName> = {
    dashboard: 'layout-dashboard',
    rekap: 'clipboard-check',
    konfigurasi: 'settings',
    master: 'database',
    'master data': 'database',
    books: 'book-open',
    book: 'book-open',
    role: 'shield',
    permission: 'key',
    tahun: 'calendar',
};

interface IconRendererProps {
    name?: string | null;
    className?: string;
}

export function IconRenderer({ name, className = 'size-4' }: IconRendererProps) {
    if (!name) {
        return <Layers className={className} />;
    }

    const key = name.toLowerCase().trim().replace(/^ti\s+ti-/, '').replace(/^ti-/, '');
    const iconName = (aliasMap[key] ?? key) as IconName;

    return <DynamicIcon name={iconName} className={className} fallback={() => <Layers className={className} />} />;
}
