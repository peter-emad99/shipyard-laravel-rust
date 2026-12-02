import { useFormContext } from '@inertiajs/react';
import type { ComponentProps } from 'react';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

/** Reads the surrounding `<Form>`, so a form's children don't have to pass `processing` down. */
export function SubmitButton({ children, ...props }: ComponentProps<typeof Button>) {
    const form = useFormContext();

    return (
        <Button type="submit" disabled={form?.processing} {...props}>
            {children}
        </Button>
    );
}

export function UploadProgress({ canCancel = false }: { canCancel?: boolean }) {
    const form = useFormContext();
    if (!form?.progress) return null;

    return (
        <div className="flex items-center gap-3">
            <Progress value={form.progress.percentage ?? 0} aria-label="Upload progress" className="w-full" />
            {canCancel && form.processing && (
                <Button type="button" variant="ghost" size="sm" onClick={() => form.cancel()}>
                    Cancel
                </Button>
            )}
        </div>
    );
}
