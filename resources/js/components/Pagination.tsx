import { Link } from '@inertiajs/react';

import { cn } from 'cn';
import { decodeLabel } from '@/lib/format';
import type { Paginator } from '@/types';

/** Renders a `Paginator`'s `links` array; every link keeps the filters `appends(&filters)` added on the server. */
export function Pagination({ paginator, only }: { paginator: Paginator<unknown>; only?: string[] }) {
    if (paginator.last_page <= 1) return null;

    return (
        <nav className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-muted-foreground">
                Showing {paginator.from}–{paginator.to} of {paginator.total}
            </p>
            <div className="flex flex-wrap gap-1">
                {paginator.links.map((link, index) =>
                    link.url ? (
                        <Link
                            key={index}
                            href={link.url}
                            only={only}
                            preserveScroll
                            preserveState
                            prefetch
                            className={cn(
                                'rounded-md border px-2.5 py-1 hover:bg-accent',
                                link.active && 'border-primary bg-primary text-primary-foreground hover:bg-primary',
                            )}
                        >
                            {decodeLabel(link.label)}
                        </Link>
                    ) : (
                        <span key={index} className="px-2.5 py-1 text-muted-foreground">
                            {decodeLabel(link.label)}
                        </span>
                    ),
                )}
            </div>
        </nav>
    );
}
