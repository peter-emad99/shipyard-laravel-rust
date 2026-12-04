import { ChevronDown, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { cn } from 'cn';

import { Code } from './Code';
import { CodeBlock, renderInlineCode } from './CodeDrawer';
import { Predict } from './Predict';
import { groups, type RustOnly, rustOnly } from './rustOnly';

/** Every piece of syntax PHP and JavaScript don’t have, grouped, searchable, each with a real line from the app. */
export function RustOnlyList() {
    const [group, setGroup] = useState<string>('all');
    const [query, setQuery] = useState('');
    const [elsewhere, setElsewhere] = useState(true);

    const shown = useMemo(() => {
        const text = query.trim().toLowerCase();
        return rustOnly.filter(
            (entry) =>
                (group === 'all' || entry.group === group) &&
                (elsewhere || !entry.elsewhere) &&
                (!text || [entry.syntax, entry.say, entry.meaning].some((field) => field.toLowerCase().includes(text))),
        );
    }, [group, query, elsewhere]);

    return (
        <div className="grid grid-cols-1 gap-4">
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search syntax, e.g. let else"
                        aria-label="Search Rust-only syntax"
                        className="pl-8"
                    />
                </div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by group">
                    {['all', ...groups].map((name) => (
                        <Button
                            key={name}
                            size="sm"
                            variant={group === name ? 'default' : 'outline'}
                            aria-pressed={group === name}
                            onClick={() => setGroup(name)}
                        >
                            {name === 'all' ? 'All' : name}
                        </Button>
                    ))}
                </div>
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Checkbox checked={elsewhere} onCheckedChange={(checked) => setElsewhere(checked)} />
                    Include syntax this app doesn’t use
                </label>
            </div>

            {shown.length === 0 && <p className="text-sm text-muted-foreground">Nothing matches.</p>}

            {groups.map((name) => {
                const entries = shown.filter((entry) => entry.group === name);
                if (entries.length === 0) return null;
                return (
                    <section key={name} className="grid grid-cols-1 gap-3">
                        <h3 className="text-sm font-semibold text-muted-foreground">{name}</h3>
                        {entries.map((entry) => (
                            <RustOnlyCard key={entry.id} entry={entry} />
                        ))}
                    </section>
                );
            })}
        </div>
    );
}

export function RustOnlyCard({ entry }: { entry: RustOnly }) {
    const [open, setOpen] = useState(false);

    return (
        <article id={entry.id} className="grid scroll-mt-20 grid-cols-1 gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <code className="rounded bg-violet-100 px-2 py-0.5 font-mono text-sm font-semibold text-violet-900 dark:bg-violet-950 dark:text-violet-100">
                    {entry.syntax}
                </code>
                <span className="text-sm italic">{entry.say}</span>
                {entry.elsewhere && (
                    <span className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">
                        Not in this app, common elsewhere
                    </span>
                )}
            </header>

            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                <p className="text-sm">{renderInlineCode(entry.meaning)}</p>
                {entry.ref ? (
                    <CodeBlock codeRef={entry.ref} />
                ) : (
                    entry.example && <Code code={entry.example} chips={false} />
                )}
            </div>

            <Button
                variant="ghost"
                size="sm"
                className="justify-self-start"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
            >
                <ChevronDown className={cn('transition-transform', open && 'rotate-180')} />
                {open ? 'Hide' : 'Compare with PHP and JS, then check yourself'}
            </Button>

            {open && (
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                    <dl className="grid gap-2 text-sm">
                        <Row term="PHP" text={entry.php} />
                        <Row term="JavaScript" text={entry.js} />
                        <Row term="Why Rust" text={entry.why} />
                    </dl>
                    <Predict prediction={entry.check} />
                </div>
            )}
        </article>
    );
}

function Row({ term, text }: { term: string; text: string }) {
    return (
        <div className="grid grid-cols-[6rem_1fr] gap-2">
            <dt className="font-medium">{term}</dt>
            <dd className="text-muted-foreground">{renderInlineCode(text)}</dd>
        </div>
    );
}
