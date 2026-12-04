import { PageLink } from '@/components/PageLink';

import { renderInlineCode } from './CodeDrawer';
import { symbols } from './decode';
import { rustOnlyUrl } from './rustOnly';

const sets = [
    {
        title: 'Only in Rust',
        help: 'New to you. Each one links to a full explanation with a line from this app.',
        items: symbols.filter((symbol) => symbol.entry),
    },
    {
        title: 'Looks familiar, reads a little differently',
        help: 'You’ve seen these in PHP or JavaScript. Watch the small differences.',
        items: symbols.filter((symbol) => !symbol.entry),
    },
];

export function Symbols() {
    return (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {sets.map(({ title, help, items }) => (
                <section key={title} className="grid content-start gap-2 rounded-xl border bg-card px-4 py-3 shadow-sm">
                    <h3 className="text-sm font-semibold">{title}</h3>
                    <p className="text-xs text-muted-foreground">{help}</p>
                    <dl>
                        {items.map(({ symbol, read, example, entry }) => (
                            <div
                                key={symbol}
                                className="grid grid-cols-[4rem_1fr_auto] items-baseline gap-3 border-b py-1.5 text-sm last:border-b-0"
                            >
                                <dt className="font-mono font-semibold text-violet-700 dark:text-violet-300">
                                    {entry ? (
                                        <PageLink
                                            href={rustOnlyUrl(entry)}
                                            className="underline-offset-2 hover:underline"
                                        >
                                            {symbol}
                                        </PageLink>
                                    ) : (
                                        symbol
                                    )}
                                </dt>
                                <dd className="text-muted-foreground">{renderInlineCode(read)}</dd>
                                <dd className="hidden font-mono text-xs sm:block">{example}</dd>
                            </div>
                        ))}
                    </dl>
                </section>
            ))}
        </div>
    );
}
