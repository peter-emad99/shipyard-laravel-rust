import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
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
                        <Button
                            key={index}
                            size="sm"
                            variant={link.active ? 'default' : 'outline'}
                            nativeButton={false}
                            render={<PageLink href={link.url} only={only} preserveScroll preserveState />}
                        >
                            {decodeLabel(link.label)}
                        </Button>
                    ) : (
                        <Button key={index} size="sm" variant="ghost" disabled>
                            {decodeLabel(link.label)}
                        </Button>
                    ),
                )}
            </div>
        </nav>
    );
}
