import type * as React from 'react';

export function PageHeader({
    title,
    description,
    actions,
}: {
    title: React.ReactNode;
    description?: React.ReactNode;
    actions?: React.ReactNode;
}) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="grid gap-1">
                <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                {description && <p className="text-sm text-muted-foreground">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
    return <div className={`animate-pulse rounded-md bg-muted ${className}`} />;
}

export function Panel({
    title,
    action,
    children,
    className = '',
}: {
    title?: React.ReactNode;
    action?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <section className={`rounded-xl border bg-card text-card-foreground shadow-sm ${className}`}>
            {title && (
                <header className="flex items-center justify-between gap-2 border-b px-4 py-3">
                    <h2 className="text-sm font-semibold">{title}</h2>
                    {action}
                </header>
            )}
            <div className="p-4">{children}</div>
        </section>
    );
}
