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

interface JenisLampuItem {
    id: number;
    kode: string;
    nama: string;
    watt_default: number | null;
    umur_teknis_jam: number | null;
}

interface JenisLampuFormData {
    kode: string;
    nama: string;
    watt_default: string;
    umur_teknis_jam: string;
}

const emptyForm: JenisLampuFormData = { kode: '', nama: '', watt_default: '', umur_teknis_jam: '' };

export default function JenisLampuPage({
    daftarJenisLampu,
    can,
}: {
    daftarJenisLampu: JenisLampuItem[];
    can: { create: boolean; update: boolean; delete: boolean };
}) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<JenisLampuItem | null>(null);
    const [itemToDelete, setItemToDelete] = useState<JenisLampuItem | null>(null);

    const form = useForm<JenisLampuFormData>(emptyForm);

    const openCreateModal = () => {
        setSelectedItem(null);
        form.setData({ ...emptyForm });
        form.clearErrors();
        setIsFormOpen(true);
    };

    const openEditModal = (item: JenisLampuItem) => {
        setSelectedItem(item);
        form.setData({
            kode: item.kode,
            nama: item.nama,
            watt_default: item.watt_default?.toString() ?? '',
            umur_teknis_jam: item.umur_teknis_jam?.toString() ?? '',
        });
        form.clearErrors();
        setIsFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedItem) {
            form.put(`/referensi/jenis-lampu/${selectedItem.id}`, { onSuccess: () => setIsFormOpen(false) });
        } else {
            form.post('/referensi/jenis-lampu', { onSuccess: () => setIsFormOpen(false) });
        }
    };

    const handleDelete = () => {
        if (!itemToDelete) return;
        router.delete(`/referensi/jenis-lampu/${itemToDelete.id}`, {
            onSuccess: () => setItemToDelete(null),
        });
    };

    return (
        <AuthenticatedLayout
            title="Jenis Lampu"
            description="Kelola referensi jenis lampu untuk data PJU"
            headerAction={
                can.create && (
                    <Button size="sm" onClick={openCreateModal} className="gap-1.5">
                        <Plus className="size-4" />
                        <span>Tambah Jenis Lampu</span>
                    </Button>
                )
            }
        >
            <Head title="Jenis Lampu" />

            <Card className="shadow-xs">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold">Daftar Jenis Lampu</CardTitle>
                    <CardDescription>Referensi jenis lampu yang dipakai pada data titik PJU</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="border-t overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-16 text-center">No</TableHead>
                                    <TableHead>Kode</TableHead>
                                    <TableHead>Nama</TableHead>
                                    <TableHead className="text-right">Watt Default</TableHead>
                                    <TableHead className="text-right">Umur Teknis (jam)</TableHead>
                                    <TableHead className="text-right w-28 pr-4">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {daftarJenisLampu.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                            Belum ada data jenis lampu.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    daftarJenisLampu.map((item, index) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="text-center font-medium text-xs text-muted-foreground">
                                                {index + 1}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">{item.kode}</TableCell>
                                            <TableCell className="font-semibold text-sm">{item.nama}</TableCell>
                                            <TableCell className="text-right text-sm">{item.watt_default ?? '-'}</TableCell>
                                            <TableCell className="text-right text-sm">{item.umur_teknis_jam ?? '-'}</TableCell>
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
                title={selectedItem ? 'Edit Jenis Lampu' : 'Tambah Jenis Lampu'}
                description={selectedItem ? 'Perbarui data jenis lampu.' : 'Isi data jenis lampu baru.'}
                onSubmit={handleSubmit}
                processing={form.processing}
                isEdit={Boolean(selectedItem)}
            >
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="kode">Kode</Label>
                        <Input
                            id="kode"
                            placeholder="sodium_150w"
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
                            placeholder="Sodium 150 W"
                            value={form.data.nama}
                            onChange={(e) => form.setData('nama', e.target.value)}
                            className={form.errors.nama ? 'border-destructive' : ''}
                        />
                        {form.errors.nama && <p className="text-xs text-destructive">{form.errors.nama}</p>}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="watt_default">Watt Default</Label>
                            <Input
                                id="watt_default"
                                type="number"
                                min={0}
                                placeholder="150"
                                value={form.data.watt_default}
                                onChange={(e) => form.setData('watt_default', e.target.value)}
                                className={form.errors.watt_default ? 'border-destructive' : ''}
                            />
                            {form.errors.watt_default && <p className="text-xs text-destructive">{form.errors.watt_default}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="umur_teknis_jam">Umur Teknis (jam)</Label>
                            <Input
                                id="umur_teknis_jam"
                                type="number"
                                min={0}
                                placeholder="24000"
                                value={form.data.umur_teknis_jam}
                                onChange={(e) => form.setData('umur_teknis_jam', e.target.value)}
                                className={form.errors.umur_teknis_jam ? 'border-destructive' : ''}
                            />
                            {form.errors.umur_teknis_jam && <p className="text-xs text-destructive">{form.errors.umur_teknis_jam}</p>}
                        </div>
                    </div>
                </div>
            </FormDialog>

            <ConfirmDeleteDialog
                open={Boolean(itemToDelete)}
                onOpenChange={(open) => !open && setItemToDelete(null)}
                title="Hapus Jenis Lampu?"
                description={
                    <>
                        Apakah Anda yakin ingin menghapus jenis lampu{' '}
                        <span className="font-semibold text-foreground">{itemToDelete?.nama}</span>?
                    </>
                }
                onConfirm={handleDelete}
                confirmLabel="Hapus"
            />
        </AuthenticatedLayout>
    );
}
