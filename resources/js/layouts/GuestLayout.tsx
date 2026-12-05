import { Link, usePage } from '@inertiajs/react';
import { Anchor, GraduationCap } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { LearningProvider, useLearning } from '@/learn/LearningContext';

export default function GuestLayout({ children }: { children: ReactNode }) {
    return (
        <LearningProvider>
            <GuestShell>{children}</GuestShell>
        </LearningProvider>
    );
}

function GuestShell({ children }: { children: ReactNode }) {
    const { props } = usePage();
    const { enabled, toggle } = useLearning();

    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-12">
            <Button
                variant={enabled ? 'secondary' : 'outline'}
                size="sm"
                onClick={toggle}
                className="absolute top-4 right-4"
            >
                <GraduationCap /> Learning mode {enabled ? 'on' : 'off'}
            </Button>

            <Link href="/" className="mb-8 flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-lg bg-orange-600 text-white dark:bg-orange-500 dark:text-orange-950">
                    <Anchor className="size-4" />
                </span>
                <span className="text-xl font-semibold tracking-tight">{props.name}</span>
            </Link>

            <div className="w-full max-w-md">
                {props.status && (
                    <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                        {props.status}
                    </p>
                )}
                <div className="rounded-xl border bg-card p-8 shadow-xs">{children}</div>
            </div>

            <p className="mt-8 text-xs text-muted-foreground">
                Demo logins: <code>test@example.com</code> (admin), <code>abigail@example.com</code>,{' '}
                <code>james@example.com</code>, all with password <code>password</code>
            </p>
        </div>
    );
}
