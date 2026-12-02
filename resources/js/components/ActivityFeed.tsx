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

export function FeedSkeleton() {
    return (
        <div className="grid gap-3">
            {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                    <Skeleton className="size-7 rounded-full" />
                    <Skeleton className="h-4 flex-1" />
                </div>
            ))}
        </div>
    );
}
