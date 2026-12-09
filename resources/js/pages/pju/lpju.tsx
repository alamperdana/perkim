import { useState } from "react";
import { Head, router } from "@inertiajs/react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AuthenticatedLayout } from "@/components/layout/authenticated-layout";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { ConfirmDeleteDialog } from "@/components/crud/confirm-delete-dialog";
import { LpjuData, LpjuFormDialog } from "@/components/pju/lpju-form";
import { ReferensiLpju } from "@/components/pju/lpju-form-fields";

interface LpjuRow extends LpjuData {
    wilayah_nama: string;
    status_lampu_nama: string;
    kondisi_fisik_nama: string;
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface LpjuProps {
    daftarLpju: {
        data: LpjuRow[];
        current_page: number;
        per_page: number;
        from: number | null;
        links: PaginationLink[];
    };
    referensi: ReferensiLpju;
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
    };
}

const labelKategori: Record<string, string> = {
    jalan: "Jalan",
    pemukiman: "Pemukiman",
};

export default function LpjuPage({ daftarLpju, referensi, can }: LpjuProps) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<LpjuRow | null>(null);
    const [itemToDelete, setItemToDelete] = useState<LpjuRow | null>(null);

    const handleAdd = () => {
        setSelectedItem(null);
        setIsFormOpen(true);
    };

    const handleEdit = (item: LpjuRow) => {
        setSelectedItem(item);
        setIsFormOpen(true);
    };

    const handleDelete = () => {
        if (!itemToDelete) return;
        router.delete(`/lpju/${itemToDelete.id}`, {
            onSuccess: () => setItemToDelete(null),
        });
    };

    const handlePage = (url: string | null) => {
        if (url)
            router.get(url, {}, { preserveScroll: true, preserveState: true });
    };

    return (
        <AuthenticatedLayout
            title="Lampu Penerangan Jalan Umum"
            description="Kelola data titik lampu penerangan jalan umum"
            headerAction={
                can.create && (
                    <Button size="sm" className="gap-1.5" onClick={handleAdd}>
                        <Plus className="size-4" />
                        <span>Tambah LPJU</span>
                    </Button>
                )
            }
        >
            <Head title="Lampu Penerangan Jalan Umum" />

            <Card className="shadow-xs">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold">
                        Daftar LPJU
                    </CardTitle>
                    <CardDescription>
                        Titik lampu yang terdaftar beserta wilayah dan
                        kondisinya
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto border-t">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-16 text-center">
                                        No
                                    </TableHead>
                                    <TableHead>Nama PJU</TableHead>
                                    <TableHead>Kode PJU</TableHead>
                                    <TableHead>Kategori</TableHead>
                                    <TableHead>Nama Jalan</TableHead>
                                    <TableHead>Wilayah</TableHead>
                                    <TableHead>Status Lampu</TableHead>
                                    <TableHead>Kondisi Fisik</TableHead>
                                    <TableHead className="w-28 pr-4 text-right">
                                        Aksi
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {daftarLpju.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={9}
                                            className="h-24 text-center text-muted-foreground"
                                        >
                                            Belum ada data LPJU.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    daftarLpju.data.map((item, index) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="text-center text-xs font-medium text-muted-foreground">
                                                {(daftarLpju.from ?? 1) + index}
                                            </TableCell>
                                            <TableCell className="text-sm font-semibold">
                                                {item.nama_pju || "-"}
                                            </TableCell>
                                            <TableCell>
                                                {item.kode_pju}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="outline"
                                                    className="text-xs"
                                                >
                                                    {labelKategori[
                                                        item.kategori
                                                    ] ?? item.kategori}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                {item.nama_jalan || "-"}
                                            </TableCell>
                                            <TableCell>
                                                {item.wilayah_nama}
                                            </TableCell>
                                            <TableCell>
                                                {item.status_lampu_nama}
                                            </TableCell>
                                            <TableCell>
                                                {item.kondisi_fisik_nama}
                                            </TableCell>
                                            <TableCell className="pr-4 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    {can.update && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-8"
                                                            onClick={() =>
                                                                handleEdit(item)
                                                            }
                                                        >
                                                            <Pencil className="size-3.5" />
                                                            <span className="sr-only">
                                                                Edit
                                                            </span>
                                                        </Button>
                                                    )}
                                                    {can.delete && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-8 text-destructive hover:bg-destructive/10"
                                                            onClick={() =>
                                                                setItemToDelete(
                                                                    item,
                                                                )
                                                            }
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                            <span className="sr-only">
                                                                Hapus
                                                            </span>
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

            {daftarLpju.links.length > 3 && (
                <div className="mt-4 flex flex-wrap items-center justify-end gap-1">
                    {daftarLpju.links.map((link, i) => (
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

            <LpjuFormDialog
                key={selectedItem?.id ?? "tambah"}
                open={isFormOpen}
                onOpenChange={setIsFormOpen}
                data={selectedItem}
                referensi={referensi}
            />

            <ConfirmDeleteDialog
                open={Boolean(itemToDelete)}
                onOpenChange={(open) => !open && setItemToDelete(null)}
                title="Hapus Data LPJU?"
                description={
                    <>
                        Apakah Anda yakin ingin menghapus titik{" "}
                        <span className="font-semibold text-foreground">
                            {itemToDelete?.kode_pju}
                        </span>
                        ?
                    </>
                }
                onConfirm={handleDelete}
                confirmLabel="Hapus"
            />
        </AuthenticatedLayout>
    );
}
