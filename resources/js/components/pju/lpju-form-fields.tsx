import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Combobox } from '@/components/ui/combobox';

export interface Opsi {
    id: number;
    nama: string;
}

export const KOSONG = '__kosong__';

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
            <Label htmlFor={id}>{label}</Label>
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
}

export function InputField({ id, label, placeholder, type = 'text', value, onChange, error }: InputFieldProps) {
    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>
            <Input
                id={id}
                type={type}
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={error ? 'border-destructive' : ''}
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
