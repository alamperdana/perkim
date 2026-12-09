import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

// Baris untuk tabel titik. Ikon lokasi memindahkan peta ke titik itu dan menutup modal.
export interface BarisTitikPeta {
    id: number;
    nama: string;
    kode: string;
    status: string;
    alamat: string;
    lat: number;
    lng: number;
}

interface ModalTabelTitikProps {
    terbuka: boolean;
    onTerbuka: (terbuka: boolean) => void;
    judul: string;
    deskripsi: string;
    baris: BarisTitikPeta[];
    onLokasi: (baris: BarisTitikPeta) => void;
}

// Modal di atas peta berisi daftar titik. Kolom Aksi di kiri, sama dengan tabel layer service.
export function ModalTabelTitik({ terbuka, onTerbuka, judul, deskripsi, baris, onLokasi }: ModalTabelTitikProps) {
    return (
        <Dialog open={terbuka} onOpenChange={onTerbuka}>
            <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
                <DialogHeader className="border-b px-6 py-4 text-start">
                    <DialogTitle>{judul}</DialogTitle>
                    <DialogDescription>{deskripsi}</DialogDescription>
                </DialogHeader>
                <div className="flex-1 overflow-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-28 pl-4">Aksi</TableHead>
                                <TableHead>No</TableHead>
                                <TableHead>Nama</TableHead>
                                <TableHead>Kode</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Alamat</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {baris.map((b, i) => (
                                <TableRow key={b.id}>
                                    <TableCell className="pl-4">
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            onClick={() => onLokasi(b)}
                                            aria-label={`Tampilkan lokasi ${b.nama}`}
                                            title="Tampilkan lokasi"
                                        >
                                            <MapPin aria-hidden="true" />
                                        </Button>
                                    </TableCell>
                                    <TableCell>{i + 1}</TableCell>
                                    <TableCell className="font-medium">{b.nama}</TableCell>
                                    <TableCell>{b.kode}</TableCell>
                                    <TableCell>{b.status}</TableCell>
                                    <TableCell>{b.alamat}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    {baris.length === 0 && (
                        <p className="px-6 py-6 text-center text-sm text-muted-foreground">Data tidak tersedia.</p>
                    )}
                </div>
                <div className="border-t px-6 py-3 text-sm text-muted-foreground">{baris.length} titik ditampilkan</div>
            </DialogContent>
        </Dialog>
    );
}
