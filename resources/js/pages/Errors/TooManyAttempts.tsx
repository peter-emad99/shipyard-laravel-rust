import { Link } from '@inertiajs/react';
import { Timer } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function TooManyAttempts({ seconds }: { seconds: number }) {
    const [left, setLeft] = useState(seconds);

    useEffect(() => {
        if (left <= 0) return;
        const timer = setTimeout(() => setLeft((s) => s - 1), 1000);
        return () => clearTimeout(timer);
    }, [left]);

    return (
        <div className="mx-auto mt-16 grid max-w-md justify-items-center gap-4 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-red-100 text-red-700">
                <Timer className="size-7" />
            </span>
            <h1 className="text-xl font-semibold">Slow down a little</h1>
            <p className="text-sm text-muted-foreground">
                You hit a rate limit. The <code>TooManyAttempts</code> error is rendered as this page by{' '}
                <code>with_errors</code> in <code>src/app.rs</code>.
            </p>
            <p className="font-mono text-3xl tabular-nums">{left > 0 ? `${left}s` : 'Ready'}</p>
            <Link href="/dashboard" className="text-sm underline">
                Back to the dashboard
            </Link>
        </div>
    );
}
