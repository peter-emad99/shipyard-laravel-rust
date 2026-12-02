import { type InertiaLinkProps, Link } from '@inertiajs/react';

/** Pages that show the same data share a tag, so one change clears exactly those prefetched pages. */
export const cacheTag = { work: 'work', inbox: 'inbox' } as const;

function tagsFor(href: string): string[] {
    const path = href.replace(/^https?:\/\/[^/]+/, '');
    if (/^\/(dashboard|projects|tasks|reports|search)\b/.test(path)) return [cacheTag.work];
    if (path.startsWith('/notifications')) return [cacheTag.inbox];
    return [];
}

/** A link that prefetches on hover and tags the result by what the page shows. */
export function PageLink({ href, ...props }: Omit<InertiaLinkProps, 'href'> & { href: string }) {
    return <Link href={href} prefetch cacheTags={tagsFor(href)} {...props} />;
}
