import { FormEvent, useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { FormDialog } from '@/components/crud/form-dialog';
import { InputField, KOSONG, Opsi, SelectField } from '@/components/pju/lpju-form-fields';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PilihLokasiPeta } from '@/components/peta/pilih-lokasi-peta';
import { cariWilayahDariTitik, DataWilayah, HasilWilayah, muatDataWilayah } from '@/lib/peta-wilayah';

export interface PanelData {
    id: number;
    kode_panel: string;
    id_pelanggan_pln: string | null;
    nomor_meter: string | null;
    daya_va: number | null;
    jenis_tarif: string;
    lat: number;
    lng: number;
    wilayah_id: number | null;
    alamat_lokasi: string | null;
    status_panel: string;
    is_aktif: boolean;
}

export interface ReferensiPanel {
    wilayah: Opsi[];
}

interface PanelFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    data: PanelData | null;
    referensi: ReferensiPanel;
}

const jenisTarifOpsi = [
    { value: 'meterisasi', label: 'Meterisasi' },
    { value: 'abodemen', label: 'Abodemen' },
    { value: 'non_pln', label: 'Non PLN' },
];

const statusPanelOpsi = [
    { value: 'normal', label: 'Normal' },
    { value: 'gangguan', label: 'Gangguan' },
    { value: 'rusak', label: 'Rusak' },
];

/** Angka dari server menjadi string untuk field. Nilai null menjadi string kosong. */
const teks = (value: number | string | null | undefined) => (value == null ? '' : String(value));

/** ID referensi menjadi nilai Select, atau KOSONG bila belum dipilih. */
const idSelect = (value: number | null | undefined) => (value ? String(value) : KOSONG);

/** Nilai KOSONG dan string kosong dikirim sebagai null. */
const kosongJadiNull = (value: string) => (value === KOSONG || value === '' ? null : value);

const nilaiAwal = (data: PanelData | null) => ({
    kode_panel: data?.kode_panel ?? '',
    id_pelanggan_pln: teks(data?.id_pelanggan_pln),
    nomor_meter: teks(data?.nomor_meter),
    daya_va: teks(data?.daya_va),
    jenis_tarif: data?.jenis_tarif ?? 'meterisasi',
    lat: teks(data?.lat),
    lng: teks(data?.lng),
    wilayah_id: idSelect(data?.wilayah_id),
    alamat_lokasi: teks(data?.alamat_lokasi),
    status_panel: data?.status_panel ?? 'normal',
});

type FormState = ReturnType<typeof nilaiAwal>;


export function PanelFormDialog({ open, onOpenChange, data, referensi }: PanelFormDialogProps) {
    const isEdit = Boolean(data);
    const form = useForm<FormState>(nilaiAwal(data));
    const [dataWilayah, setDataWilayah] = useState<DataWilayah | null>(null);
    const [gagalMuatWilayah, setGagalMuatWilayah] = useState(false);
    // Kabkota, kecamatan, dan kelurahan dari posisi pin. Ditampilkan di bawah peta.
    const [wilayahTerpilih, setWilayahTerpilih] = useState<HasilWilayah | null>(null);
    const [pesanLokasi, setPesanLokasi] = useState<string | null>(null);

    // Komponen tetap ter-mount saat dialog ditutup, jadi isi form diset ulang setiap dibuka.
    useEffect(() => {
        if (open) {
            form.setData(nilaiAwal(data));
            form.clearErrors();
            setPesanLokasi(null);
            setWilayahTerpilih(null);
        }
    }, [open, data?.id]);

    // Data wilayah dimuat saat dialog dibuka. Dari sini nama wilayah untuk data lama bisa dicari.
    useEffect(() => {
        if (!open) return;
        muatDataWilayah()
            .then((hasil) => {
                setDataWilayah(hasil);
                setGagalMuatWilayah(false);
                if (data?.wilayah_id) {
                    const kel = hasil.kelurahan.find((f) => f.properties.id === data.wilayah_id);
                    if (kel) {
                        setWilayahTerpilih({
                            kabkota: kel.properties.WADMKK,
                            kecamatan: kel.properties.WADMKC ?? '',
                            kelurahan: kel.properties.NAMOBJ,
                            wilayahId: kel.properties.id,
                        });
                    }
                }
            })
            .catch(() => setGagalMuatWilayah(true));
    }, [open, data?.id]);

    // Peta digeser atau lokasi diambil dari GPS: koordinat diisi, lalu wilayah dicari dari titik pusat peta.
    const pilihTitik = (lat: number, lng: number) => {
        form.setData('lat', lat.toFixed(7));
        form.setData('lng', lng.toFixed(7));
        if (!dataWilayah) return;
        const hasil = cariWilayahDariTitik(lng, lat, dataWilayah);
        if (!hasil) {
            setWilayahTerpilih(null);
            form.setData('wilayah_id', KOSONG);
            setPesanLokasi('Titik ini berada di luar data wilayah Kota Jambi. Wilayah tidak diisi.');
            return;
        }
        setPesanLokasi(null);
        setWilayahTerpilih(hasil);
        form.setData('wilayah_id', hasil.wilayahId ? String(hasil.wilayahId) : KOSONG);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        const payload = {
            ...form.data,
            id_pelanggan_pln: kosongJadiNull(form.data.id_pelanggan_pln),
            nomor_meter: kosongJadiNull(form.data.nomor_meter),
            daya_va: kosongJadiNull(form.data.daya_va),
            wilayah_id: kosongJadiNull(form.data.wilayah_id),
            alamat_lokasi: kosongJadiNull(form.data.alamat_lokasi),
        };

        const selesai = {
            onSuccess: () => onOpenChange(false),
        };

        form.transform(() => payload);

        if (isEdit && data) {
            form.put(`/panel/${data.id}`, selesai);
        } else {
            form.post('/panel', selesai);
        }
    };

    return (
        <FormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? 'Edit KWH Meter PJU' : 'Tambah KWH Meter PJU'}
            description="Isi data panel kelistrikan (box panel / APP PLN) yang menyuplai titik PJU"
            onSubmit={handleSubmit}
            processing={form.processing}
            isEdit={isEdit}
            size="sm:max-w-2xl"
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                    id="kode_panel"
                    label="Kode Panel"
                    placeholder="PNL-JBI-0045"
                    value={form.data.kode_panel}
                    onChange={(v) => form.setData('kode_panel', v)}
                    error={form.errors.kode_panel}
                />
                <SelectField
                    id="jenis_tarif"
                    label="Jenis Tarif"
                    placeholder="Pilih jenis tarif"
                    value={form.data.jenis_tarif}
                    onChange={(v) => form.setData('jenis_tarif', v)}
                    options={jenisTarifOpsi}
                    error={form.errors.jenis_tarif}
                />
                <InputField
                    id="id_pelanggan_pln"
                    label="ID Pelanggan PLN"
                    placeholder="Nomor IDPEL"
                    value={form.data.id_pelanggan_pln}
                    onChange={(v) => form.setData('id_pelanggan_pln', v)}
                    error={form.errors.id_pelanggan_pln}
                />
                <InputField
                    id="nomor_meter"
                    label="Nomor Meter"
                    placeholder="Nomor meter KWH"
                    value={form.data.nomor_meter}
                    onChange={(v) => form.setData('nomor_meter', v)}
                    error={form.errors.nomor_meter}
                />
                <InputField
                    id="daya_va"
                    label="Daya (VA)"
                    placeholder="2200"
                    type="number"
                    value={form.data.daya_va}
                    onChange={(v) => form.setData('daya_va', v)}
                    error={form.errors.daya_va}
                />
                <SelectField
                    id="status_panel"
                    label="Status Panel"
                    placeholder="Pilih status panel"
                    value={form.data.status_panel}
                    onChange={(v) => form.setData('status_panel', v)}
                    options={statusPanelOpsi}
                    error={form.errors.status_panel}
                />
                <div className="space-y-2 sm:col-span-2">
                    <Label>Lokasi Panel</Label>
                    <PilihLokasiPeta
                        lat={form.data.lat === '' ? null : Number(form.data.lat)}
                        lng={form.data.lng === '' ? null : Number(form.data.lng)}
                        onChange={pilihTitik}
                    />
                    <p className="text-xs text-muted-foreground">Geser peta sampai pin berada di lokasi yang diinginkan. Koordinat dan wilayah terisi otomatis.</p>
                    {pesanLokasi && <p className="text-xs text-destructive">{pesanLokasi}</p>}
                    {gagalMuatWilayah && <p className="text-xs text-destructive">Data wilayah gagal dimuat. Wilayah tidak bisa dicari otomatis.</p>}
                </div>
                <InputField
                    id="lat"
                    label="Latitude"
                    placeholder="-1.6101229"
                    value={form.data.lat}
                    onChange={(v) => form.setData('lat', v)}
                    error={form.errors.lat}
                />
                <InputField
                    id="lng"
                    label="Longitude"
                    placeholder="103.6131203"
                    value={form.data.lng}
                    onChange={(v) => form.setData('lng', v)}
                    error={form.errors.lng}
                />
                <div className="space-y-2">
                    <Label>Kecamatan</Label>
                    <Input value={wilayahTerpilih?.kecamatan ?? ''} readOnly placeholder="Otomatis dari peta" />
                </div>
                <div className="space-y-2">
                    <Label>Kelurahan</Label>
                    <Input value={wilayahTerpilih?.kelurahan ?? ''} readOnly placeholder="Otomatis dari peta" />
                </div>
                {form.errors.wilayah_id && <p className="text-xs text-destructive sm:col-span-2">{form.errors.wilayah_id}</p>}
                <div className="sm:col-span-2">
                    <InputField
                        id="alamat_lokasi"
                        label="Alamat Lokasi"
                        placeholder="Jl. Jenderal Sudirman"
                        value={form.data.alamat_lokasi}
                        onChange={(v) => form.setData('alamat_lokasi', v)}
                        error={form.errors.alamat_lokasi}
                    />
                </div>
            </div>
        </FormDialog>
    );
}
