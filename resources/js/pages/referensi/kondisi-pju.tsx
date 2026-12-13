import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FormDialog } from '@/components/crud/form-dialog';
import { ConfirmDeleteDialog } from '@/components/crud/confirm-delete-dialog';

interface KondisiItem {
    id: number;
    kode: string;
    nama: string;
}

interface KondisiFormData {
    kode: string;
    nama: string;
}

const emptyForm: KondisiFormData = { kode: '', nama: '' };

export default function KondisiPjuPage({
    daftarKondisi,
    can,
}: {
    daftarKondisi: KondisiItem[];
    can: { create: boolean; update: boolean; delete: boolean };
}) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<KondisiItem | null>(null);
    const [itemToDelete, setItemToDelete] = useState<KondisiItem | null>(null);

    const form = useForm<KondisiFormData>(emptyForm);

    const openCreateModal = () => {
        setSelectedItem(null);
        form.setData({ ...emptyForm });
        form.clearErrors();
        setIsFormOpen(true);
    };

    const openEditModal = (item: KondisiItem) => {
        setSelectedItem(item);
        form.setData({ kode: item.kode, nama: item.nama });
        form.clearErrors();
        setIsFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedItem) {
            form.put(`/referensi/kondisi-pju/${selectedItem.id}`, { onSuccess: () => setIsFormOpen(false) });
        } else {
            form.post('/referensi/kondisi-pju', { onSuccess: () => setIsFormOpen(false) });
        }
    };

    const handleDelete = () => {
        if (!itemToDelete) return;
        router.delete(`/referensi/kondisi-pju/${itemToDelete.id}`, {
            onSuccess: () => setItemToDelete(null),
        });
    };

    return (
        <AuthenticatedLayout
            title="Kondisi PJU"
            description="Kelola referensi kondisi fisik PJU"
            headerAction={
                can.create && (
                    <Button size="sm" onClick={openCreateModal} className="gap-1.5">
                        <Plus className="size-4" />
                        <span>Tambah Kondisi</span>
                    </Button>
                )
            }
        >
            <Head title="Kondisi PJU" />

            <Card className="shadow-xs">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold">Daftar Kondisi PJU</CardTitle>
                    <CardDescription>Referensi kondisi fisik yang dipakai pada data titik PJU</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="border-t overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-16 text-center">No</TableHead>
                                    <TableHead>Kode</TableHead>
                                    <TableHead>Nama</TableHead>
                                    <TableHead className="text-right w-28 pr-4">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {daftarKondisi.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                            Belum ada data kondisi PJU.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    daftarKondisi.map((item, index) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="text-center font-medium text-xs text-muted-foreground">
                                                {index + 1}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">{item.kode}</TableCell>
                                            <TableCell className="font-semibold text-sm">{item.nama}</TableCell>
                                            <TableCell className="text-right pr-4">
                                                <div className="flex items-center justify-end gap-1">
                                                    {can.update && (
                                                        <Button variant="ghost" size="icon" className="size-8" onClick={() => openEditModal(item)}>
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

            <FormDialog
                open={isFormOpen}
                onOpenChange={setIsFormOpen}
                title={selectedItem ? 'Edit Kondisi PJU' : 'Tambah Kondisi PJU'}
                description={selectedItem ? 'Perbarui data kondisi PJU.' : 'Isi data kondisi PJU baru.'}
                onSubmit={handleSubmit}
                processing={form.processing}
                isEdit={Boolean(selectedItem)}
            >
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="kode">Kode</Label>
                        <Input
                            id="kode"
                            placeholder="baik"
                            value={form.data.kode}
                            onChange={(e) => form.setData('kode', e.target.value)}
                            className={form.errors.kode ? 'border-destructive' : ''}
                        />
                        {form.errors.kode && <p className="text-xs text-destructive">{form.errors.kode}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="nama">Nama</Label>
                        <Input
                            id="nama"
                            placeholder="Baik"
                            value={form.data.nama}
                            onChange={(e) => form.setData('nama', e.target.value)}
                            className={form.errors.nama ? 'border-destructive' : ''}
                        />
                        {form.errors.nama && <p className="text-xs text-destructive">{form.errors.nama}</p>}
                    </div>
                </div>
            </FormDialog>

            <ConfirmDeleteDialog
                open={Boolean(itemToDelete)}
                onOpenChange={(open) => !open && setItemToDelete(null)}
                title="Hapus Kondisi PJU?"
                description={
                    <>
                        Apakah Anda yakin ingin menghapus kondisi PJU{' '}
                        <span className="font-semibold text-foreground">{itemToDelete?.nama}</span>?
                    </>
                }
                onConfirm={handleDelete}
                confirmLabel="Hapus"
            />
        </AuthenticatedLayout>
    );
}
