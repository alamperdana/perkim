import { useState } from "react";
import { Head, router } from "@inertiajs/react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AuthenticatedLayout } from "@/components/layout/authenticated-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmDeleteDialog } from "@/components/crud/confirm-delete-dialog";
import { PerbaikanData, PerbaikanFormDialog, ReferensiPerbaikan, labelStatus, labelTindakan } from "@/components/pju/perbaikan-form";

interface PerbaikanRow extends PerbaikanData {
    kode_pju: string;
    nama_pju: string;
    tanggal_perbaikan_tampil: string;
    teknisi_nama: string;
    jumlah_foto: number;
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PerbaikanProps {
    daftarPerbaikan: {
        data: PerbaikanRow[];
        from: number | null;
        links: PaginationLink[];
    };
    referensi: ReferensiPerbaikan;
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
    };
}

export default function PerbaikanPage({ daftarPerbaikan, referensi, can }: PerbaikanProps) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<PerbaikanRow | null>(null);
    const [itemToDelete, setItemToDelete] = useState<PerbaikanRow | null>(null);

    const handleAdd = () => {
        setSelectedItem(null);
        setIsFormOpen(true);
    };

    const handleEdit = (item: PerbaikanRow) => {
        setSelectedItem(item);
        setIsFormOpen(true);
    };

    const handleDelete = () => {
        if (!itemToDelete) return;
        router.delete(`/perbaikan/${itemToDelete.id}`, {
            onSuccess: () => setItemToDelete(null),
        });
    };

    const handlePage = (url: string | null) => {
        if (url) router.get(url, {}, { preserveScroll: true, preserveState: true });
    };

    return (
        <AuthenticatedLayout
            title="Perbaikan PJU"
            description="Riwayat perbaikan dan penggantian komponen PJU oleh teknisi"
            headerAction={
                can.create && (
                    <Button size="sm" className="gap-1.5" onClick={handleAdd}>
                        <Plus className="size-4" />
                        <span>Tambah Perbaikan</span>
                    </Button>
                )
            }
        >
            <Head title="Perbaikan PJU" />

            <Card className="shadow-xs">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold">Daftar Perbaikan</CardTitle>
                    <CardDescription>Riwayat perbaikan PJU terbaru ditampilkan lebih dulu</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto border-t">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-16 text-center">No</TableHead>
                                    <TableHead>Tanggal</TableHead>
                                    <TableHead>PJU</TableHead>
                                    <TableHead>Tindakan</TableHead>
                                    <TableHead>Komponen</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Teknisi</TableHead>
                                    <TableHead>Foto</TableHead>
                                    <TableHead className="w-28 pr-4 text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {daftarPerbaikan.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                                            Belum ada data perbaikan.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    daftarPerbaikan.data.map((item, index) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="text-center text-xs font-medium text-muted-foreground">
                                                {(daftarPerbaikan.from ?? 1) + index}
                                            </TableCell>
                                            <TableCell>{item.tanggal_perbaikan_tampil}</TableCell>
                                            <TableCell>
                                                <div className="text-sm font-semibold">{item.kode_pju}</div>
                                                <div className="text-xs text-muted-foreground">{item.nama_pju}</div>
                                            </TableCell>
                                            <TableCell>{labelTindakan[item.jenis_tindakan] ?? item.jenis_tindakan}</TableCell>
                                            <TableCell>
                                                {item.komponen_diganti || "-"}
                                                <span className="text-xs text-muted-foreground"> ({item.jumlah_unit} unit)</span>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="text-xs">
                                                    {labelStatus[item.status_pasca_perbaikan] ?? item.status_pasca_perbaikan}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>{item.teknisi_nama}</TableCell>
                                            <TableCell>{item.jumlah_foto}</TableCell>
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

            {daftarPerbaikan.links.length > 3 && (
                <div className="mt-4 flex flex-wrap items-center justify-end gap-1">
                    {daftarPerbaikan.links.map((link, i) => (
                        <Button
                            key={i}
                            variant={link.active ? "default" : "outline"}
                            size="sm"
                            disabled={!link.url}
                            onClick={() => handlePage(link.url)}
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    ))}
                </div>
            )}

            <PerbaikanFormDialog
                key={selectedItem?.id ?? "tambah"}
                open={isFormOpen}
                onOpenChange={setIsFormOpen}
                data={selectedItem}
                referensi={referensi}
            />

            <ConfirmDeleteDialog
                open={Boolean(itemToDelete)}
                onOpenChange={(open) => !open && setItemToDelete(null)}
                title="Hapus Data Perbaikan?"
                description={
                    <>
                        Apakah Anda yakin ingin menghapus riwayat perbaikan{" "}
                        <span className="font-semibold text-foreground">{itemToDelete?.kode_pju}</span>?
                    </>
                }
                onConfirm={handleDelete}
                confirmLabel="Hapus"
            />
        </AuthenticatedLayout>
    );
}
