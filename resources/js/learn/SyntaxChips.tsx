import { PageLink } from '@/components/PageLink';

import { marksIn, rustOnlyById, rustOnlyUrl } from './rustOnly';

/** The Rust-only marks in a snippet, each linked to what it means. */
export function SyntaxChips({ code }: { code: string }) {
    const found = marksIn(code);
    if (found.length === 0) return null;

    return (
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>Rust-only here:</span>
            {found.map(({ label, entry }) => (
                <PageLink
                    key={entry}
                    href={rustOnlyUrl(entry)}
                    title={rustOnlyById.get(entry)?.say}
                    className="rounded-full border px-2 py-0.5 font-mono text-[11px] text-foreground hover:border-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                >
                    {label}
                </PageLink>
            ))}
        </p>
    );
}
