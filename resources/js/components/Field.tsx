import type * as React from 'react';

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
    hint?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <label className={cn('grid gap-1.5 text-sm', className)}>
            <span className="font-medium">{label}</span>
            {children}
            {hint && !error && <span className="text-xs text-muted-foreground">{hint}</span>}
            {error && <span className="text-xs text-destructive">{error}</span>}
        </label>
    );
}

const control =
    'w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30';

export function Select({ className, ...props }: React.ComponentProps<'select'>) {
    return <select className={cn(control, 'h-9', className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
    return <textarea className={cn(control, 'min-h-24', className)} {...props} />;
}
