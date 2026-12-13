import { FormEvent, useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { FormDialog } from '@/components/crud/form-dialog';
import { InputField, KOSONG, LabelTeks, ReferensiLpju, SelectField } from '@/components/pju/lpju-form-fields';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { FotoAsetField } from '@/components/pju/foto-aset-field';
import { PilihLokasiPeta } from '@/components/peta/pilih-lokasi-peta';
import { cariWilayahDariTitik, DataWilayah, HasilWilayah, muatDataWilayah } from '@/lib/peta-wilayah';

export interface LpjuData {
    id: number;
    kode_pju: string;
    nama_pju: string | null;
    kategori: string;
    sumber_daya: string;
    panel_id: number | null;
    wilayah_id: number | null;
    nama_jalan: string | null;
    alamat_lokasi: string | null;
    rt: string | null;
    rw: string | null;
    lat: number;
    lng: number;
    jenis_jalan_id: number | null;
    jenis_tiang_id: number | null;
    tinggi_tiang_m: number | null;
    jenis_lengan: string | null;
    jenis_lampu_id: number | null;
    jumlah_mata_lampu: number;
    daya_watt: number | null;
    tahun_pasang: number | null;
    masa_garansi_bulan: number | null;
    status_lampu_id: number | null;
    kondisi_fisik_id: number | null;
    is_aktif: boolean;
}

interface LpjuFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    data: LpjuData | null;
    referensi: ReferensiLpju;
}

const kategoriOpsi = [
    { value: 'jalan', label: 'Jalan' },
    { value: 'pemukiman', label: 'Pemukiman' },
];

const sumberDayaOpsi = [
    { value: 'pln', label: 'PLN' },
    { value: 'solar_cell', label: 'Solar Cell' },
    { value: 'hybrid', label: 'Hybrid' },
];

const jenisLenganOpsi = [
    { value: 'single', label: 'Single' },
    { value: 'double', label: 'Double' },
    { value: 'triple', label: 'Triple' },
    { value: 'sorot', label: 'Sorot' },
];

/** Angka dari server menjadi string untuk field. Nilai null menjadi string kosong. */
const teks = (value: number | string | null | undefined) => (value == null ? '' : String(value));

/** ID referensi menjadi nilai Select, atau KOSONG bila belum dipilih. */
const idSelect = (value: number | null | undefined) => (value ? String(value) : KOSONG);

/** Nilai KOSONG dan string kosong dikirim sebagai null. */
const kosongJadiNull = (value: string) => (value === KOSONG || value === '' ? null : value);

const nilaiAwal = (data: LpjuData | null) => ({
    kode_pju: data?.kode_pju ?? '',
    nama_pju: teks(data?.nama_pju),
    kategori: data?.kategori ?? 'jalan',
    sumber_daya: data?.sumber_daya ?? 'pln',
    panel_id: idSelect(data?.panel_id),
    wilayah_id: idSelect(data?.wilayah_id),
    nama_jalan: teks(data?.nama_jalan),
    alamat_lokasi: teks(data?.alamat_lokasi),
    rt: teks(data?.rt),
    rw: teks(data?.rw),
    lat: teks(data?.lat),
    lng: teks(data?.lng),
    jenis_jalan_id: idSelect(data?.jenis_jalan_id),
    jenis_tiang_id: idSelect(data?.jenis_tiang_id),
    tinggi_tiang_m: teks(data?.tinggi_tiang_m),
    jenis_lengan: data?.jenis_lengan ?? KOSONG,
    jenis_lampu_id: idSelect(data?.jenis_lampu_id),
    jumlah_mata_lampu: teks(data?.jumlah_mata_lampu ?? 1),
    daya_watt: teks(data?.daya_watt),
    tahun_pasang: teks(data?.tahun_pasang),
    masa_garansi_bulan: teks(data?.masa_garansi_bulan),
    status_lampu_id: idSelect(data?.status_lampu_id),
    kondisi_fisik_id: idSelect(data?.kondisi_fisik_id),
    foto: [] as File[],
});

type FormState = ReturnType<typeof nilaiAwal>;

const opsiRef = (items: { id: number; nama: string }[]) =>
    items.map((item) => ({ value: String(item.id), label: item.nama }));

export function LpjuFormDialog({ open, onOpenChange, data, referensi }: LpjuFormDialogProps) {
    const isEdit = Boolean(data);
    const form = useForm<FormState>(nilaiAwal(data));
    const [dataWilayah, setDataWilayah] = useState<DataWilayah | null>(null);
    const [gagalMuatWilayah, setGagalMuatWilayah] = useState(false);
    // Kecamatan dan kelurahan dari posisi pin. Ditampilkan di bawah peta.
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
            panel_id: kosongJadiNull(form.data.panel_id),
            wilayah_id: kosongJadiNull(form.data.wilayah_id),
            jenis_jalan_id: kosongJadiNull(form.data.jenis_jalan_id),
            jenis_tiang_id: kosongJadiNull(form.data.jenis_tiang_id),
            jenis_lengan: kosongJadiNull(form.data.jenis_lengan),
            jenis_lampu_id: kosongJadiNull(form.data.jenis_lampu_id),
            status_lampu_id: kosongJadiNull(form.data.status_lampu_id),
            kondisi_fisik_id: kosongJadiNull(form.data.kondisi_fisik_id),
            alamat_lokasi: kosongJadiNull(form.data.alamat_lokasi),
            rt: kosongJadiNull(form.data.rt),
            rw: kosongJadiNull(form.data.rw),
            tinggi_tiang_m: kosongJadiNull(form.data.tinggi_tiang_m),
            daya_watt: kosongJadiNull(form.data.daya_watt),
            tahun_pasang: kosongJadiNull(form.data.tahun_pasang),
            masa_garansi_bulan: kosongJadiNull(form.data.masa_garansi_bulan),
        };

        const selesai = {
            onSuccess: () => onOpenChange(false),
        };

        form.transform(() => payload);

        if (isEdit && data) {
            form.put(`/lpju/${data.id}`, selesai);
        } else {
            form.post('/lpju', selesai);
        }
    };

    return (
        <FormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? 'Edit LPJU' : 'Tambah LPJU'}
            description="Isi data titik lampu penerangan jalan umum"
            onSubmit={handleSubmit}
            processing={form.processing}
            isEdit={isEdit}
            size="sm:max-w-3xl"
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                    id="kode_pju"
                    label="Kode PJU *"
                    placeholder="PJU-JBI-00123"
                    value={form.data.kode_pju}
                    onChange={(v) => form.setData('kode_pju', v)}
                    error={form.errors.kode_pju}
                />
                <InputField
                    id="nama_pju"
                    label="Nama PJU *"
                    placeholder="PJU Simpang Sudirman"
                    value={form.data.nama_pju}
                    onChange={(v) => form.setData('nama_pju', v)}
                    error={form.errors.nama_pju}
                />
                <SelectField
                    id="kategori"
                    label="Kategori *"
                    placeholder="Pilih kategori"
                    value={form.data.kategori}
                    onChange={(v) => form.setData('kategori', v)}
                    options={kategoriOpsi}
                    error={form.errors.kategori}
                />
                <SelectField
                    id="sumber_daya"
                    label="Sumber Daya *"
                    placeholder="Pilih sumber daya"
                    value={form.data.sumber_daya}
                    onChange={(v) => form.setData('sumber_daya', v)}
                    options={sumberDayaOpsi}
                    error={form.errors.sumber_daya}
                />
                <SelectField
                    id="panel_id"
                    label="Panel *"
                    placeholder="Pilih panel"
                    value={form.data.panel_id}
                    onChange={(v) => form.setData('panel_id', v)}
                    options={[{ value: KOSONG, label: '-' }, ...opsiRef(referensi.panel)]}
                    error={form.errors.panel_id}
                />
                <div className="space-y-2">
                    <LabelTeks htmlFor="nama_panel_terpilih" label="Nama Panel" />
                    <Input
                        id="nama_panel_terpilih"
                        value={referensi.panel.find((p) => String(p.id) === form.data.panel_id)?.nama_panel ?? ''}
                        readOnly
                        placeholder="Otomatis dari panel yang dipilih"
                    />
                </div>
                <div className="sm:col-span-2">
                    <InputField
                        id="nama_jalan"
                        label="Nama Jalan *"
                        placeholder="Jl. Jenderal Sudirman"
                        value={form.data.nama_jalan}
                        onChange={(v) => form.setData('nama_jalan', v)}
                        error={form.errors.nama_jalan}
                    />
                </div>
                <div className="space-y-2 sm:col-span-2">
                    <LabelTeks htmlFor="alamat_lokasi" label="Alamat Lokasi *" />
                    <Textarea
                        id="alamat_lokasi"
                        rows={2}
                        placeholder="Jl. Jenderal Sudirman No. 12"
                        value={form.data.alamat_lokasi}
                        onChange={(e) => form.setData('alamat_lokasi', e.target.value)}
                        className={`min-h-0 field-sizing-fixed ${form.errors.alamat_lokasi ? 'border-destructive' : ''}`}
                    />
                    {form.errors.alamat_lokasi && <p className="text-xs text-destructive">{form.errors.alamat_lokasi}</p>}
                </div>
                <InputField
                    id="rt"
                    label="RT *"
                    placeholder="001"
                    inputMode="numeric"
                    maxLength={3}
                    value={form.data.rt}
                    onChange={(v) => form.setData('rt', v.replace(/\D/g, ''))}
                    error={form.errors.rt}
                />
                <InputField
                    id="rw"
                    label="RW *"
                    placeholder="005"
                    inputMode="numeric"
                    maxLength={3}
                    value={form.data.rw}
                    onChange={(v) => form.setData('rw', v.replace(/\D/g, ''))}
                    error={form.errors.rw}
                />
                <div className="space-y-2 sm:col-span-2">
                    <LabelTeks label="Lokasi PJU *" />
                    <PilihLokasiPeta
                        lat={form.data.lat === '' ? null : Number(form.data.lat)}
                        lng={form.data.lng === '' ? null : Number(form.data.lng)}
                        onChange={pilihTitik}
                        lokasiLama={isEdit && data ? { lat: data.lat, lng: data.lng } : null}
                    />
                    <p className="text-xs text-muted-foreground">Geser peta sampai pin berada di lokasi yang diinginkan. Koordinat dan wilayah terisi otomatis.{isEdit && ' Titik abu-abu adalah lokasi sebelum diubah.'}</p>
                    {pesanLokasi && <p className="text-xs text-destructive">{pesanLokasi}</p>}
                    {gagalMuatWilayah && <p className="text-xs text-destructive">Data wilayah gagal dimuat. Wilayah tidak bisa dicari otomatis.</p>}
                </div>
                <InputField
                    id="lat"
                    label="Latitude *"
                    placeholder="-1.6101229"
                    value={form.data.lat}
                    onChange={(v) => form.setData('lat', v)}
                    error={form.errors.lat}
                />
                <InputField
                    id="lng"
                    label="Longitude *"
                    placeholder="103.6131203"
                    value={form.data.lng}
                    onChange={(v) => form.setData('lng', v)}
                    error={form.errors.lng}
                />
                <div className="space-y-2">
                    <LabelTeks label="Kecamatan *" />
                    <Input value={wilayahTerpilih?.kecamatan ?? ''} readOnly placeholder="Otomatis dari peta" />
                </div>
                <div className="space-y-2">
                    <LabelTeks label="Kelurahan *" />
                    <Input value={wilayahTerpilih?.kelurahan ?? ''} readOnly placeholder="Otomatis dari peta" />
                </div>
                {form.errors.wilayah_id && <p className="text-xs text-destructive sm:col-span-2">{form.errors.wilayah_id}</p>}
                <SelectField
                    id="jenis_jalan_id"
                    label="Jenis Jalan *"
                    placeholder="Pilih jenis jalan"
                    value={form.data.jenis_jalan_id}
                    onChange={(v) => form.setData('jenis_jalan_id', v)}
                    options={[{ value: KOSONG, label: '-' }, ...opsiRef(referensi.jenisJalan)]}
                    error={form.errors.jenis_jalan_id}
                />
                <SelectField
                    id="jenis_tiang_id"
                    label="Jenis Tiang *"
                    placeholder="Pilih jenis tiang"
                    value={form.data.jenis_tiang_id}
                    onChange={(v) => form.setData('jenis_tiang_id', v)}
                    options={[{ value: KOSONG, label: '-' }, ...opsiRef(referensi.jenisTiang)]}
                    error={form.errors.jenis_tiang_id}
                />
                <InputField
                    id="tinggi_tiang_m"
                    label="Tinggi Tiang (m) *"
                    placeholder="9.0"
                    value={form.data.tinggi_tiang_m}
                    onChange={(v) => form.setData('tinggi_tiang_m', v)}
                    error={form.errors.tinggi_tiang_m}
                />
                <SelectField
                    id="jenis_lengan"
                    label="Jenis Lengan *"
                    placeholder="Pilih jenis lengan"
                    value={form.data.jenis_lengan}
                    onChange={(v) => form.setData('jenis_lengan', v)}
                    options={[{ value: KOSONG, label: '-' }, ...jenisLenganOpsi]}
                    error={form.errors.jenis_lengan}
                />
                <SelectField
                    id="jenis_lampu_id"
                    label="Jenis Lampu *"
                    placeholder="Pilih jenis lampu"
                    value={form.data.jenis_lampu_id}
                    onChange={(v) => form.setData('jenis_lampu_id', v)}
                    options={[{ value: KOSONG, label: '-' }, ...opsiRef(referensi.jenisLampu)]}
                    error={form.errors.jenis_lampu_id}
                />
                <InputField
                    id="jumlah_mata_lampu"
                    label="Jumlah Mata Lampu *"
                    placeholder="1"
                    type="number"
                    value={form.data.jumlah_mata_lampu}
                    onChange={(v) => form.setData('jumlah_mata_lampu', v)}
                    error={form.errors.jumlah_mata_lampu}
                />
                <InputField
                    id="daya_watt"
                    label="Daya (Watt) *"
                    placeholder="90"
                    type="number"
                    value={form.data.daya_watt}
                    onChange={(v) => form.setData('daya_watt', v)}
                    error={form.errors.daya_watt}
                />
                <InputField
                    id="tahun_pasang"
                    label="Tahun Pasang *"
                    placeholder="2024"
                    type="number"
                    value={form.data.tahun_pasang}
                    onChange={(v) => form.setData('tahun_pasang', v)}
                    error={form.errors.tahun_pasang}
                />
                <InputField
                    id="masa_garansi_bulan"
                    label="Masa Garansi (bulan) *"
                    placeholder="36"
                    type="number"
                    value={form.data.masa_garansi_bulan}
                    onChange={(v) => form.setData('masa_garansi_bulan', v)}
                    error={form.errors.masa_garansi_bulan}
                />
                <SelectField
                    id="status_lampu_id"
                    label="Status Lampu *"
                    placeholder="Pilih status lampu"
                    value={form.data.status_lampu_id}
                    onChange={(v) => form.setData('status_lampu_id', v)}
                    options={[{ value: KOSONG, label: '-' }, ...opsiRef(referensi.statusLampu)]}
                    error={form.errors.status_lampu_id}
                />
                <SelectField
                    id="kondisi_fisik_id"
                    label="Kondisi Fisik *"
                    placeholder="Pilih kondisi fisik"
                    value={form.data.kondisi_fisik_id}
                    onChange={(v) => form.setData('kondisi_fisik_id', v)}
                    options={[{ value: KOSONG, label: '-' }, ...opsiRef(referensi.kondisiFisik)]}
                    error={form.errors.kondisi_fisik_id}
                />
                {!isEdit && (
                    <FotoAsetField
                        id="foto"
                        label="Foto Tiang Lampu"
                        berkas={form.data.foto}
                        onChange={(berkas) => form.setData('foto', berkas)}
                        errors={form.errors}
                    />
                )}
            </div>
        </FormDialog>
    );
}