import { FormEvent, useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { FormDialog } from '@/components/crud/form-dialog';
import { InputField, KOSONG, LabelTeks, SelectField } from '@/components/pju/lpju-form-fields';
import { FotoAsetField } from '@/components/pju/foto-aset-field';
import { Textarea } from '@/components/ui/textarea';

export interface PerbaikanData {
    id: number;
    pju_id: number;
    tanggal_perbaikan: string;
    jenis_tindakan: string;
    komponen_diganti: string | null;
    jumlah_unit: number;
    sumber_stok: string;
    estimasi_biaya: string | null;
    catatan_teknis: string | null;
    status_pasca_perbaikan: string;
}

export interface ReferensiPerbaikan {
    titik: { id: number; nama: string }[];
    jenisTindakan: string[];
    sumberStok: string[];
    statusPasca: string[];
}

interface PerbaikanFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    data: PerbaikanData | null;
    referensi: ReferensiPerbaikan;
}

export const labelTindakan: Record<string, string> = {
    ganti_lampu: 'Ganti Lampu',
    ganti_driver_ballast: 'Ganti Driver/Ballast',
    perbaikan_kabel: 'Perbaikan Kabel',
    perbaikan_panel_mcb: 'Perbaikan Panel/MCB',
    ganti_baterai_solar: 'Ganti Baterai Solar',
    perbaikan_tiang: 'Perbaikan Tiang',
    lainnya: 'Lainnya',
};

export const labelSumber: Record<string, string> = {
    gudang_dinas: 'Gudang Dinas',
    klaim_garansi: 'Klaim Garansi',
    pengadaan_langsung: 'Pengadaan Langsung',
};

export const labelStatus: Record<string, string> = {
    menyala_normal: 'Menyala Normal',
    butuh_tindakan_lanjutan: 'Butuh Tindakan Lanjutan',
};

interface PerbaikanFormState {
    pju_id: string;
    tanggal_perbaikan: string;
    jenis_tindakan: string;
    komponen_diganti: string;
    jumlah_unit: string;
    sumber_stok: string;
    estimasi_biaya: string;
    catatan_teknis: string;
    status_pasca_perbaikan: string;
    foto_sebelum: File[];
    foto_sesudah: File[];
}

const nilaiAwal = (data: PerbaikanData | null): PerbaikanFormState => ({
    pju_id: data ? String(data.pju_id) : KOSONG,
    tanggal_perbaikan: data ? data.tanggal_perbaikan : '',
    jenis_tindakan: data ? data.jenis_tindakan : KOSONG,
    komponen_diganti: data?.komponen_diganti ?? '',
    jumlah_unit: data ? String(data.jumlah_unit) : '1',
    sumber_stok: data ? data.sumber_stok : KOSONG,
    estimasi_biaya: data?.estimasi_biaya ?? '',
    catatan_teknis: data?.catatan_teknis ?? '',
    status_pasca_perbaikan: data ? data.status_pasca_perbaikan : KOSONG,
    foto_sebelum: [],
    foto_sesudah: [],
});

/** Error foto dari server berbentuk `foto_sebelum.0`. Diubah ke `foto.0` agar FotoAsetField bisa menampilkannya. */
const errorFoto = (errors: Record<string, string>, prefix: string): Record<string, string> =>
    Object.fromEntries(
        Object.entries(errors)
            .filter(([kunci]) => kunci === prefix || kunci.startsWith(`${prefix}.`))
            .map(([kunci, teks]) => [kunci.replace(prefix, 'foto'), teks]),
    );

export function PerbaikanFormDialog({ open, onOpenChange, data, referensi }: PerbaikanFormDialogProps) {
    const isEdit = Boolean(data);
    const form = useForm<PerbaikanFormState>(nilaiAwal(data));

    useEffect(() => {
        if (open) {
            form.setData(nilaiAwal(data));
            form.clearErrors();
        }
        // form sengaja tidak masuk dependensi: hanya reset saat dialog dibuka atau data berganti.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, data]);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        const selesai = {
            onSuccess: () => onOpenChange(false),
        };

        // PHP tidak membaca body multipart pada PUT, jadi edit dikirim sebagai POST dengan _method=PUT.
        form.transform((d) => (isEdit ? { ...d, _method: 'put' } : d));

        if (isEdit && data) {
            form.post(`/perbaikan/${data.id}`, selesai);
        } else {
            form.post('/perbaikan', selesai);
        }
    };

    const error = (kunci: keyof PerbaikanFormState) => form.errors[kunci] as string | undefined;

    return (
        <FormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? 'Edit Perbaikan' : 'Tambah Perbaikan'}
            description="Catat tindakan perbaikan atau penggantian komponen PJU beserta foto sebelum dan sesudah."
            onSubmit={handleSubmit}
            processing={form.processing}
            isEdit={isEdit}
            size="sm:max-w-2xl"
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectField
                    id="pju_id"
                    label="PJU *"
                    placeholder="Pilih PJU"
                    value={form.data.pju_id}
                    onChange={(v) => form.setData('pju_id', v)}
                    options={referensi.titik.map((t) => ({ value: String(t.id), label: t.nama }))}
                    error={error('pju_id')}
                />

                <InputField
                    id="tanggal_perbaikan"
                    label="Tanggal Perbaikan *"
                    type="datetime-local"
                    value={form.data.tanggal_perbaikan}
                    onChange={(v) => form.setData('tanggal_perbaikan', v)}
                    error={error('tanggal_perbaikan')}
                />

                <SelectField
                    id="jenis_tindakan"
                    label="Jenis Tindakan *"
                    placeholder="Pilih tindakan"
                    value={form.data.jenis_tindakan}
                    onChange={(v) => form.setData('jenis_tindakan', v)}
                    options={referensi.jenisTindakan.map((v) => ({ value: v, label: labelTindakan[v] ?? v }))}
                    error={error('jenis_tindakan')}
                />

                <InputField
                    id="komponen_diganti"
                    label="Komponen Diganti"
                    placeholder="Misal: Lampu LED 90W"
                    value={form.data.komponen_diganti}
                    onChange={(v) => form.setData('komponen_diganti', v)}
                    error={error('komponen_diganti')}
                />

                <InputField
                    id="jumlah_unit"
                    label="Jumlah Unit *"
                    type="number"
                    inputMode="numeric"
                    value={form.data.jumlah_unit}
                    onChange={(v) => form.setData('jumlah_unit', v.replace(/\D/g, ''))}
                    error={error('jumlah_unit')}
                />

                <SelectField
                    id="sumber_stok"
                    label="Sumber Stok *"
                    placeholder="Pilih sumber"
                    value={form.data.sumber_stok}
                    onChange={(v) => form.setData('sumber_stok', v)}
                    options={referensi.sumberStok.map((v) => ({ value: v, label: labelSumber[v] ?? v }))}
                    error={error('sumber_stok')}
                />

                <InputField
                    id="estimasi_biaya"
                    label="Estimasi Biaya (Rp)"
                    type="number"
                    inputMode="numeric"
                    value={form.data.estimasi_biaya}
                    onChange={(v) => form.setData('estimasi_biaya', v)}
                    error={error('estimasi_biaya')}
                />

                <SelectField
                    id="status_pasca_perbaikan"
                    label="Status Setelah Perbaikan *"
                    placeholder="Pilih status"
                    value={form.data.status_pasca_perbaikan}
                    onChange={(v) => form.setData('status_pasca_perbaikan', v)}
                    options={referensi.statusPasca.map((v) => ({ value: v, label: labelStatus[v] ?? v }))}
                    error={error('status_pasca_perbaikan')}
                />

                <div className="space-y-2 sm:col-span-2">
                    <LabelTeks htmlFor="catatan_teknis" label="Catatan Teknis" />
                    <Textarea
                        id="catatan_teknis"
                        value={form.data.catatan_teknis}
                        onChange={(e) => form.setData('catatan_teknis', e.target.value)}
                        className={error('catatan_teknis') ? 'border-destructive' : ''}
                    />
                    {error('catatan_teknis') && <p className="text-xs text-destructive">{error('catatan_teknis')}</p>}
                </div>

                <FotoAsetField
                    id="foto_sebelum"
                    label="Foto Sebelum Perbaikan"
                    berkas={form.data.foto_sebelum}
                    onChange={(berkas) => form.setData('foto_sebelum', berkas)}
                    errors={errorFoto(form.errors as Record<string, string>, 'foto_sebelum')}
                />

                <FotoAsetField
                    id="foto_sesudah"
                    label="Foto Sesudah Perbaikan"
                    berkas={form.data.foto_sesudah}
                    onChange={(berkas) => form.setData('foto_sesudah', berkas)}
                    errors={errorFoto(form.errors as Record<string, string>, 'foto_sesudah')}
                />
            </div>
        </FormDialog>
    );
}
