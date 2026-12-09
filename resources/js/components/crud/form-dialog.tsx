import React, { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface FormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    onSubmit: (e: React.FormEvent) => void;
    processing: boolean;
    isEdit: boolean;
    submitLabel?: string;
    size?: 'sm:max-w-md' | 'sm:max-w-xl' | 'sm:max-w-2xl' | 'sm:max-w-3xl';
    children: ReactNode;
}

/**
 * Dialog form tambah/edit yang seragam.
 * Tombol simpan, batal, dan status loading diatur di sini.
 */
export function FormDialog({
    open,
    onOpenChange,
    title,
    description,
    onSubmit,
    processing,
    isEdit,
    submitLabel,
    size = 'sm:max-w-md',
    children,
}: FormDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className={cn('flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0', size)}>
                <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
                    <DialogHeader className="shrink-0 border-b px-6 py-4 pr-12">
                        <DialogTitle>{title}</DialogTitle>
                        {description && <DialogDescription>{description}</DialogDescription>}
                    </DialogHeader>

                    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>

                    <DialogFooter className="shrink-0 border-t px-6 py-4">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Menyimpan...
                                </>
                            ) : isEdit ? (
                                'Simpan Perubahan'
                            ) : (
                                submitLabel ?? 'Tambah'
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
