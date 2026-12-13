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

interface StatusItem {
    id: number;
    kode: string;
    nama: string;
    warna_marker_hex: string | null;
}

interface StatusFormData {
    kode: string;
    nama: string;
    warna_marker_hex: string;
}

const emptyForm: StatusFormData = { kode: '', nama: '', warna_marker_hex: '' };

export default function StatusPjuPage({
    daftarStatus,
    can,
}: {
    daftarStatus: StatusItem[];
    can: { create: boolean; update: boolean; delete: boolean };
}) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<StatusItem | null>(null);
    const [itemToDelete, setItemToDelete] = useState<StatusItem | null>(null);

    const form = useForm<StatusFormData>(emptyForm);

    const openCreateModal = () => {
        setSelectedItem(null);
        form.setData({ ...emptyForm });
        form.clearErrors();
        setIsFormOpen(true);
    };

    const openEditModal = (item: StatusItem) => {
        setSelectedItem(item);
        form.setData({ kode: item.kode, nama: item.nama, warna_marker_hex: item.warna_marker_hex ?? '' });
        form.clearErrors();
        setIsFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedItem) {
            form.put(`/referensi/status-pju/${selectedItem.id}`, { onSuccess: () => setIsFormOpen(false) });
        } else {
            form.post('/referensi/status-pju', { onSuccess: () => setIsFormOpen(false) });
        }
    };

    const handleDelete = () => {
        if (!itemToDelete) return;
        router.delete(`/referensi/status-pju/${itemToDelete.id}`, {
            onSuccess: () => setItemToDelete(null),
        });
    };

    return (
        <AuthenticatedLayout
            title="Status PJU"
            description="Kelola referensi status lampu PJU beserta warna marker peta"
            headerAction={
                can.create && (
                    <Button size="sm" onClick={openCreateModal} className="gap-1.5">
                        <Plus className="size-4" />
                        <span>Tambah Status</span>
                    </Button>
                )
            }
        >
            <Head title="Status PJU" />

            <Card className="shadow-xs">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold">Daftar Status PJU</CardTitle>
                    <CardDescription>Referensi status lampu yang dipakai pada data titik PJU</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="border-t overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-16 text-center">No</TableHead>
                                    <TableHead>Kode</TableHead>
                                    <TableHead>Nama</TableHead>
                                    <TableHead>Warna Marker</TableHead>
                                    <TableHead className="text-right w-28 pr-4">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {daftarStatus.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                            Belum ada data status PJU.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    daftarStatus.map((item, index) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="text-center font-medium text-xs text-muted-foreground">
                                                {index + 1}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">{item.kode}</TableCell>
                                            <TableCell className="font-semibold text-sm">{item.nama}</TableCell>
                                            <TableCell>
                                                {item.warna_marker_hex ? (
                                                    <div className="flex items-center gap-2 text-xs font-mono">
                                                        <span
                                                            className="inline-block size-3.5 rounded-full border"
                                                            style={{ backgroundColor: item.warna_marker_hex }}
                                                        />
                                                        {item.warna_marker_hex}
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">-</span>
                                                )}
                                            </TableCell>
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
                title={selectedItem ? 'Edit Status PJU' : 'Tambah Status PJU'}
                description={selectedItem ? 'Perbarui data status PJU.' : 'Isi data status PJU baru.'}
                onSubmit={handleSubmit}
                processing={form.processing}
                isEdit={Boolean(selectedItem)}
            >
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="kode">Kode</Label>
                        <Input
                            id="kode"
                            placeholder="menyala"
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
                            placeholder="Menyala"
                            value={form.data.nama}
                            onChange={(e) => form.setData('nama', e.target.value)}
                            className={form.errors.nama ? 'border-destructive' : ''}
                        />
                        {form.errors.nama && <p className="text-xs text-destructive">{form.errors.nama}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="warna_marker_hex">Warna Marker (HEX)</Label>
                        <div className="flex items-center gap-2">
                            <span
                                className="inline-block size-9 shrink-0 rounded-md border"
                                style={{ backgroundColor: /^#[0-9a-fA-F]{6}$/.test(form.data.warna_marker_hex) ? form.data.warna_marker_hex : 'transparent' }}
                            />
                            <Input
                                id="warna_marker_hex"
                                placeholder="#22c55e"
                                maxLength={7}
                                value={form.data.warna_marker_hex}
                                onChange={(e) => form.setData('warna_marker_hex', e.target.value)}
                                className={form.errors.warna_marker_hex ? 'border-destructive' : ''}
                            />
                        </div>
                        {form.errors.warna_marker_hex && <p className="text-xs text-destructive">{form.errors.warna_marker_hex}</p>}
                    </div>
                </div>
            </FormDialog>

            <ConfirmDeleteDialog
                open={Boolean(itemToDelete)}
                onOpenChange={(open) => !open && setItemToDelete(null)}
                title="Hapus Status PJU?"
                description={
                    <>
                        Apakah Anda yakin ingin menghapus status PJU{' '}
                        <span className="font-semibold text-foreground">{itemToDelete?.nama}</span>?
                    </>
                }
                onConfirm={handleDelete}
                confirmLabel="Hapus"
            />
        </AuthenticatedLayout>
    );
}
