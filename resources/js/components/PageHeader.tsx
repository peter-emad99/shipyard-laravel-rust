import type * as React from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from 'cn';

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

export function Panel({
    title,
    action,
    children,
    className,
}: {
    title?: React.ReactNode;
    action?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <Card className={cn('gap-0 overflow-hidden py-0', className)}>
            {title && (
                <CardHeader className="flex items-center justify-between gap-2 border-b px-4 py-3 [.border-b]:pb-3">
                    <CardTitle className="text-sm">
                        <h2>{title}</h2>
                    </CardTitle>
                    {action}
                </CardHeader>
            )}
            <CardContent className="p-4">{children}</CardContent>
        </Card>
    );
}

export { Skeleton } from '@/components/ui/skeleton';
