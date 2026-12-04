import { renderInlineCode } from './CodeDrawer';
import { symbols } from './decode';

export function Symbols() {
    return (
        <dl className="grid gap-x-6 rounded-xl border bg-card px-4 py-2 shadow-sm md:grid-cols-2">
            {symbols.map(({ symbol, read, example }) => (
                <div
                    key={symbol}
                    className="grid grid-cols-[4rem_1fr_auto] items-baseline gap-3 border-b py-1.5 text-sm"
                >
                    <dt className="font-mono font-semibold text-violet-700 dark:text-violet-300">{symbol}</dt>
                    <dd className="text-muted-foreground">{renderInlineCode(read)}</dd>
                    <dd className="hidden font-mono text-xs sm:block">{example}</dd>
                </div>
            ))}
        </dl>
    );
}
