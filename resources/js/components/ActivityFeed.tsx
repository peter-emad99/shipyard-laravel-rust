import { Link } from '@inertiajs/react';

import { Avatar } from '@/components/Avatar';
import { Skeleton } from '@/components/PageHeader';
import type { ActivityEntry } from '@/types';

export function ActivityFeed({ entries }: { entries: ActivityEntry[] }) {
    if (entries.length === 0) return <p className="text-sm text-muted-foreground">No activity yet.</p>;

    return (
        <ol className="grid gap-3">
            {entries.map((entry) => (
                <li key={entry.id} className="flex items-start gap-3 text-sm">
                    {entry.user ? <Avatar user={entry.user} /> : <span className="size-7 rounded-full bg-muted" />}
                    <p className="min-w-0 flex-1">
                        <span className="font-medium">{entry.user?.name ?? 'Someone'}</span>{' '}
                        <span className="text-muted-foreground">{entry.description}</span>{' '}
                        {entry.subject.kind === 'task' && (
                            <Link href={entry.subject.url} className="font-medium hover:underline">
                                · {entry.subject.title}
                            </Link>
                        )}
                        <span className="block text-xs text-muted-foreground">{entry.when}</span>
                    </p>
                </li>
            ))}
        </ol>
    );
}

/** Rows match a loaded entry's height (name line + time line) so the feed doesn't jump when it fills in. */
export function FeedSkeleton({ rows = 5 }: { rows?: number }) {
    return (
        <div className="grid gap-3">
            {Array.from({ length: rows }, (_, i) => (
                <div key={i} className="flex items-start gap-3">
                    <Skeleton className="size-7 shrink-0 rounded-full" />
                    <div className="grid flex-1">
                        <div className="flex h-5 items-center">
                            <Skeleton className="h-3.5 w-4/5" />
                        </div>
                        <div className="flex h-4 items-center">
                            <Skeleton className="h-3 w-16" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
