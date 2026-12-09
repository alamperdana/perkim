import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Combobox } from '@/components/ui/combobox';

export interface Opsi {
    id: number;
    nama: string;
    nama_panel?: string | null;
}

export const KOSONG = '__kosong__';

/** Tanda wajib diisi, ditampilkan merah di samping label. */
export const Bintang = () => <span className="text-destructive">*</span>;

/** Label dengan akhiran " *" otomatis diubah menjadi tanda Bintang merah. */
export function LabelTeks({ htmlFor, label }: { htmlFor?: string; label: string }) {
    const wajib = label.endsWith(' *');
    return (
        <Label htmlFor={htmlFor} className={wajib ? 'gap-0' : undefined}>
            {wajib ? label.slice(0, -2) : label}
            {wajib && <Bintang />}
        </Label>
    );
}

export interface ReferensiLpju {
    panel: Opsi[];
    wilayah: Opsi[];
    jenisJalan: Opsi[];
    jenisTiang: Opsi[];
    jenisLampu: Opsi[];
    statusLampu: Opsi[];
    kondisiFisik: Opsi[];
}

interface SelectOpsiProps {
    id: string;
    label: string;
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string }[];
    error?: string;
}

/** Dropdown dengan kolom pencarian. Opsi kosong memakai KOSONG, karena Select shadcn tidak menerima string kosong. */
export function SelectField({ id, label, placeholder, value, onChange, options, error }: SelectOpsiProps) {
    return (
        <div className="space-y-2">
            <LabelTeks htmlFor={id} label={label} />
            <Combobox
                id={id}
                value={value}
                onValueChange={onChange}
                options={options}
                placeholder={placeholder}
                searchPlaceholder="Cari..."
                className={error ? 'border-destructive' : ''}
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}

interface InputFieldProps {
    id: string;
    label: string;
    placeholder?: string;
    type?: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    maxLength?: number;
    inputMode?: 'numeric' | 'text';
}

export function InputField({ id, label, placeholder, type = 'text', value, onChange, error, maxLength, inputMode }: InputFieldProps) {
    return (
        <div className="space-y-2">
            <LabelTeks htmlFor={id} label={label} />
            <Input
                id={id}
                type={type}
                inputMode={inputMode}
                maxLength={maxLength}
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={error ? 'border-destructive' : ''}
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
