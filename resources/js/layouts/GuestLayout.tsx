import { Link, usePage } from '@inertiajs/react';
import { GraduationCap } from 'lucide-react';
import type { ReactNode } from 'react';

import { LearningProvider, useLearning } from '@/learn/LearningContext';
import { cn } from 'cn';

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
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 px-4 py-12 dark:from-zinc-950 dark:via-zinc-950 dark:to-violet-950">
            <button
                type="button"
                onClick={toggle}
                className={cn(
                    'absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full border bg-white/80 px-3 py-1 text-xs font-medium backdrop-blur dark:bg-zinc-900/80',
                    enabled && 'border-violet-300 text-violet-700',
                )}
            >
                <GraduationCap className="size-3.5" /> Learning mode {enabled ? 'on' : 'off'}
            </button>

            <Link href="/" className="mb-8 flex items-center gap-2">
                <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-lg font-bold text-white shadow-lg">
                    ⚓
                </span>
                <span className="text-2xl font-semibold tracking-tight">{props.name}</span>
            </Link>

            <div className="w-full max-w-md">
                {props.status && (
                    <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {props.status}
                    </p>
                )}
                <div className="rounded-2xl border bg-card p-8 shadow-xl shadow-violet-500/5">{children}</div>
            </div>

            <p className="mt-8 text-xs text-muted-foreground">
                Demo logins: <code>test@example.com</code> (admin), <code>abigail@example.com</code>,{' '}
                <code>james@example.com</code>, all with password <code>password</code>
            </p>
        </div>
    );
}
