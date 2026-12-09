import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ConfirmDeleteDialog } from '@/components/crud/confirm-delete-dialog';
import { PanelData, PanelFormDialog, ReferensiPanel } from '@/components/pju/panel-form';

interface PanelRow extends PanelData {
    wilayah_nama: string;
    jumlah_titik: number;
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PanelProps {
    daftarPanel: {
        data: PanelRow[];
        current_page: number;
        per_page: number;
        from: number | null;
        links: PaginationLink[];
    };
    referensi: ReferensiPanel;
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
    };
}

const labelTarif: Record<string, string> = {
    meterisasi: 'Meterisasi',
    abodemen: 'Abodemen',
    non_pln: 'Non PLN',
};

const labelStatus: Record<string, string> = {
    normal: 'Normal',
    gangguan: 'Gangguan',
    rusak: 'Rusak',
};

export default function PanelPage({ daftarPanel, referensi, can }: PanelProps) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<PanelRow | null>(null);
    const [itemToDelete, setItemToDelete] = useState<PanelRow | null>(null);

    const handleAdd = () => {
        setSelectedItem(null);
        setIsFormOpen(true);
    };

    const handleEdit = (item: PanelRow) => {
        setSelectedItem(item);
        setIsFormOpen(true);
    };

    const handleDelete = () => {
        if (!itemToDelete) return;
        router.delete(`/panel/${itemToDelete.id}`, {
            onSuccess: () => setItemToDelete(null),
        });
    };

    const handlePage = (url: string | null) => {
        if (url) router.get(url, {}, { preserveScroll: true, preserveState: true });
    };

    return (
        <AuthenticatedLayout
            title="KWH Meter PJU"
            description="Kelola panel kelistrikan yang menyuplai titik PJU"
            headerAction={
                can.create && (
                    <Button size="sm" className="gap-1.5" onClick={handleAdd}>
                        <Plus className="size-4" />
                        <span>Tambah Panel</span>
                    </Button>
                )
            }
        >
            <Head title="KWH Meter PJU" />

            <Card className="shadow-xs">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold">Daftar Panel</CardTitle>
                    <CardDescription>Panel kelistrikan beserta wilayah dan jumlah titik yang disuplai</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto border-t">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-16 text-center">No</TableHead>
                                    <TableHead>Nama Panel</TableHead>
                                    <TableHead>Kode Panel</TableHead>
                                    <TableHead>ID Pelanggan PLN</TableHead>
                                    <TableHead>Tarif</TableHead>
                                    <TableHead>Wilayah</TableHead>
                                    <TableHead>Jumlah Titik</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right w-28 pr-4">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {daftarPanel.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                                            Belum ada data panel.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    daftarPanel.data.map((item, index) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="text-center text-xs font-medium text-muted-foreground">
                                                {(daftarPanel.from ?? 1) + index}
                                            </TableCell>
                                            <TableCell className="text-sm font-semibold">{item.nama_panel || '-'}</TableCell>
                                            <TableCell>{item.kode_panel}</TableCell>
                                            <TableCell>{item.id_pelanggan_pln || '-'}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="text-xs">
                                                    {labelTarif[item.jenis_tarif] ?? item.jenis_tarif}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>{item.wilayah_nama}</TableCell>
                                            <TableCell>{item.jumlah_titik}</TableCell>
                                            <TableCell>{labelStatus[item.status_panel] ?? item.status_panel}</TableCell>
                                            <TableCell className="pr-4 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    {can.update && (
                                                        <Button variant="ghost" size="icon" className="size-8" onClick={() => handleEdit(item)}>
                                                            <Pencil className="size-3.5" />
                                                            <span className="sr-only">Edit</span>
                                                        </Button>
                                                    )}
                                                    {can.delete && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-8 text-destructive hover:bg-destructive/10"
                                                            onClick={() => setItemToDelete(item)}
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                            <span className="sr-only">Hapus</span>
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            {daftarPanel.links.length > 3 && (
                <div className="mt-4 flex flex-wrap items-center justify-end gap-1">
                    {daftarPanel.links.map((link, i) => (
                        <Button
                            key={i}
                            variant={link.active ? 'default' : 'outline'}
                            size="sm"
                            disabled={!link.url}
                            onClick={() => handlePage(link.url)}
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    ))}
                </div>
            )}

            <PanelFormDialog
                key={selectedItem?.id ?? 'tambah'}
                open={isFormOpen}
                onOpenChange={setIsFormOpen}
                data={selectedItem}
                referensi={referensi}
            />

            <ConfirmDeleteDialog
                open={Boolean(itemToDelete)}
                onOpenChange={(open) => !open && setItemToDelete(null)}
                title="Hapus Data Panel?"
                description={
                    <>
                        Apakah Anda yakin ingin menghapus panel{' '}
                        <span className="font-semibold text-foreground">{itemToDelete?.kode_panel}</span>?
                    </>
                }
                onConfirm={handleDelete}
                confirmLabel="Hapus"
            />
        </AuthenticatedLayout>
    );
}


