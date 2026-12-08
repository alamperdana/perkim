import { useState } from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Check, ChevronsUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import { Popover, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export interface ComboboxOption {
    value: string;
    label: string;
}

interface ComboboxProps {
    id?: string;
    value: string;
    onValueChange: (value: string) => void;
    options: ComboboxOption[];
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    disabled?: boolean;
    className?: string;
    /** Elemen tempat popup dirender. Dibutuhkan saat dialog atau fullscreen. */
    portalContainer?: HTMLElement | null;
}

/**
 * Dropdown dengan kolom pencarian. Dipakai untuk daftar panjang, seperti kecamatan dan kelurahan.
 * API-nya mengikuti Select agar mudah diganti.
 */
export function Combobox({
    id,
    value,
    onValueChange,
    options,
    placeholder = 'Pilih...',
    searchPlaceholder = 'Cari...',
    emptyText = 'Data tidak ditemukan.',
    disabled = false,
    className,
    portalContainer,
}: ComboboxProps) {
    const [open, setOpen] = useState(false);
    const terpilih = options.find((o) => o.value === value);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    disabled={disabled}
                    className={cn('h-9 w-full justify-between font-normal', className)}
                >
                    <span className={cn('truncate', !terpilih && 'text-muted-foreground')}>
                        {terpilih ? terpilih.label : placeholder}
                    </span>
                    <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverPrimitive.Portal container={portalContainer}>
                <PopoverPrimitive.Content
                    align="start"
                    sideOffset={4}
                    className="z-50 w-(--radix-popover-trigger-width) rounded-md border bg-popover p-0 text-popover-foreground shadow-md outline-hidden"
                >
                    <Command>
                        <CommandInput placeholder={searchPlaceholder} />
                        <CommandList>
                            <CommandEmpty>{emptyText}</CommandEmpty>
                            <CommandGroup>
                                {options.map((opsi) => (
                                    <CommandItem
                                        key={opsi.value}
                                        value={opsi.label}
                                        onSelect={() => {
                                            onValueChange(opsi.value);
                                            setOpen(false);
                                        }}
                                    >
                                        <Check
                                            className={cn(
                                                'size-4',
                                                value === opsi.value ? 'opacity-100' : 'opacity-0'
                                            )}
                                        />
                                        <span className="truncate">{opsi.label}</span>
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverPrimitive.Content>
            </PopoverPrimitive.Portal>
        </Popover>
    );
}
