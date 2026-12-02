import { cloneElement, isValidElement, type ReactElement, type ReactNode, useId } from 'react';

import { Label } from '@/components/ui/label';
import { cn } from 'cn';

export function Field({
    label,
    error,
    hint,
    children,
    className,
}: {
    label: string;
    error?: string;
    hint?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    const id = useId();
    const control = isValidElement(children)
        ? cloneElement(children as ReactElement<{ id?: string; 'aria-invalid'?: boolean }>, {
              id,
              ...(error ? { 'aria-invalid': true } : {}),
          })
        : children;

    return (
        <div className={cn('grid content-start gap-1.5 text-sm', className)}>
            <Label htmlFor={id}>{label}</Label>
            {control}
            {hint && !error && <span className="text-xs text-muted-foreground">{hint}</span>}
            {error && <span className="text-xs text-destructive">{error}</span>}
        </div>
    );
}
