import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { LabelTeks } from '@/components/pju/lpju-form-fields';
import { Button } from '@/components/ui/button';

/** Batas jumlah foto per data, sama dengan aturan FotoAsetRequest. */
export const FOTO_MAKSIMAL = 5;

interface FotoAsetFieldProps {
    id: string;
    label: string;
    berkas: File[];
    onChange: (berkas: File[]) => void;
    /** Error dari server, kunci `foto` atau `foto.<indeks>`. */
    errors?: Record<string, string>;
}

/**
 * Foto aset hanya boleh diambil langsung dari kamera. Unggah dari galeri atau berkas tidak tersedia.
 * Kamera dibuka lewat getUserMedia, lalu setiap jepretan dikirim sebagai JPEG dari canvas.
 */
export function FotoAsetField({ id, label, berkas, onChange, errors = {} }: FotoAsetFieldProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const [kameraAktif, setKameraAktif] = useState(false);
    const [pratinjau, setPratinjau] = useState<{ nama: string; url: string }[]>([]);
    const [pesan, setPesan] = useState<string | null>(null);

    // URL pratinjau dibuat ulang setiap berkas berubah, lalu dilepas agar memori tidak menumpuk.
    useEffect(() => {
        const daftar = berkas.map((file) => ({ nama: file.name, url: URL.createObjectURL(file) }));
        setPratinjau(daftar);

        return () => daftar.forEach((item) => URL.revokeObjectURL(item.url));
    }, [berkas]);

    const hentikanKamera = useCallback(() => {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setKameraAktif(false);
    }, []);

    // Kamera wajib mati saat dialog ditutup atau komponen dilepas, supaya lampu kamera tidak tetap menyala.
    useEffect(() => {
        return () => {
            streamRef.current?.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        };
    }, []);

    const bukaKamera = async () => {
        setPesan(null);

        if (!navigator.mediaDevices?.getUserMedia) {
            setPesan('Browser ini tidak dapat membuka kamera. Gunakan browser lain atau akses lewat HTTPS.');
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: 'environment' } },
                audio: false,
            });
            streamRef.current = stream;
            setKameraAktif(true);
        } catch {
            setPesan('Kamera tidak dapat dibuka. Periksa izin kamera di browser.');
        }
    };

    // Stream dipasang ke elemen video setelah video dirender.
    useEffect(() => {
        if (kameraAktif && videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
            void videoRef.current.play();
        }
    }, [kameraAktif]);

    const ambilFoto = async () => {
        const video = videoRef.current;

        if (!video || !video.videoWidth) return;

        if (berkas.length >= FOTO_MAKSIMAL) {
            setPesan(`Maksimal ${FOTO_MAKSIMAL} foto per data.`);
            return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d')?.drawImage(video, 0, 0);

        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, 'image/jpeg', 0.92),
        );

        if (!blob) {
            setPesan('Foto gagal diambil. Coba lagi.');
            return;
        }

        const nama = `kamera-${Date.now()}.jpg`;
        onChange([...berkas, new File([blob], nama, { type: 'image/jpeg' })]);
        setPesan(null);
    };

    const hapus = (indeks: number) => {
        onChange(berkas.filter((_, i) => i !== indeks));
        setPesan(null);
    };

    const galat = Object.entries(errors).filter(
        ([kunci]) => kunci === 'foto' || kunci.startsWith('foto.'),
    );

    const penuh = berkas.length >= FOTO_MAKSIMAL;

    return (
        <div className="space-y-3 rounded-md border p-3 sm:col-span-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <LabelTeks htmlFor={id} label={label} />
                <span className="text-xs text-muted-foreground">
                    {berkas.length === 0
                        ? 'Belum ada foto'
                        : `${berkas.length} dari ${FOTO_MAKSIMAL} foto`}
                </span>
            </div>

            {kameraAktif ? (
                <div className="overflow-hidden rounded-2xl bg-black">
                    <video
                        ref={videoRef}
                        muted
                        playsInline
                        aria-label="Pratinjau kamera"
                        className="aspect-[3/4] w-full object-cover sm:aspect-[4/3]"
                    />
                    <div className="grid grid-cols-3 items-center px-6 py-4">
                        <button
                            type="button"
                            onClick={hentikanKamera}
                            aria-label="Tutup kamera"
                            className="flex h-11 w-11 cursor-pointer items-center justify-self-start rounded-full text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                            <X aria-hidden="true" className="mx-auto h-6 w-6" />
                        </button>
                        <button
                            type="button"
                            onClick={ambilFoto}
                            disabled={penuh}
                            aria-label="Ambil foto"
                            className="flex h-16 w-16 cursor-pointer items-center justify-center justify-self-center rounded-full border-4 border-white p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <span className="block h-full w-full rounded-full bg-white" />
                        </button>
                        <span className="justify-self-end text-xs font-medium text-white/80">
                            {berkas.length}/{FOTO_MAKSIMAL}
                        </span>
                    </div>
                </div>
            ) : (
                <Button
                    type="button"
                    variant="outline"
                    id={id}
                    onClick={bukaKamera}
                    disabled={penuh}
                >
                    <Camera aria-hidden="true" />
                    Buka Kamera
                </Button>
            )}

            <p className="text-xs text-muted-foreground">
                Foto hanya bisa diambil dari kamera, tidak bisa diunggah dari galeri. Maksimal {FOTO_MAKSIMAL} foto.
                Foto dikompres otomatis dan GPS dihapus.
            </p>

            {pesan && <p className="text-xs text-destructive">{pesan}</p>}

            {galat.map(([kunci, teks]) => (
                <p key={kunci} className="text-xs text-destructive">
                    {teks}
                </p>
            ))}

            {pratinjau.length > 0 && (
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {pratinjau.map((item, indeks) => (
                        <li key={item.url} className="rounded-md border p-1">
                            <img
                                src={item.url}
                                alt={`Pratinjau ${item.nama}`}
                                width={160}
                                height={120}
                                className="aspect-[4/3] w-full rounded-sm object-cover"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="mt-1 w-full"
                                onClick={() => hapus(indeks)}
                                aria-label={`Hapus ${item.nama}`}
                            >
                                <X aria-hidden="true" />
                                Hapus
                            </Button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
