import { Link } from '@inertiajs/react';
import { ArrowRight, Code2, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { renderInlineCode } from '@/learn/CodeDrawer';
import { codePairs, comparison, type Verdict, verdicts } from '@/learn/comparison';
import { highlight } from '@/learn/highlight';
import { useLearning } from '@/learn/LearningContext';
import { cn } from 'cn';

const verdictOrder: Verdict[] = ['missing', 'different', 'extra', 'same', 'neither'];

const tone: Record<Verdict, string> = {
    same: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    different: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
    missing: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
    extra: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
    neither: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

export default function CompareIndex() {
    const { open } = useLearning();
    const [verdict, setVerdict] = useState<Verdict | null>(null);
    const [query, setQuery] = useState('');

    const areas = useMemo(() => {
        const needle = query.trim().toLowerCase();
        const rows = comparison.filter(
            (row) =>
                (!verdict || row.verdict === verdict) &&
                (!needle || `${row.area} ${row.feature} ${row.php} ${row.rust}`.toLowerCase().includes(needle)),
        );

        return [...new Set(rows.map((row) => row.area))].map((area) => ({
            area,
            rows: rows.filter((row) => row.area === area),
        }));
    }, [verdict, query]);

    return (
        <>
            <PageHeader
                title="Laravel PHP and Laravel for Rust"
                description="What’s the same, what’s different, and what’s missing. Compares Laravel 13 with laravel-rust 0.1.4."
            />

            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                {verdictOrder.map((value) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={verdict === value}
                        onClick={() => setVerdict(verdict === value ? null : value)}
                        className={cn(
                            'grid content-start gap-1 rounded-xl border bg-card p-4 text-left shadow-sm transition hover:shadow',
                            verdict === value && 'ring-2 ring-ring',
                        )}
                    >
                        <span className="text-2xl font-semibold">
                            {comparison.filter((row) => row.verdict === value).length}
                        </span>
                        <VerdictBadge verdict={value} />
                        <span className="text-xs text-muted-foreground">{verdicts[value].help}</span>
                    </button>
                ))}
            </div>

            <section className="grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">Side by side</h2>
                    <Button variant="outline" size="sm" onClick={() => open('reports.cte')}>
                        <Code2 /> See the CTE this app runs
                    </Button>
                </div>
                {codePairs.map((pair) => (
                    <article key={pair.title} className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm">
                        <div>
                            <h3 className="font-medium">{pair.title}</h3>
                            <p className="text-sm text-muted-foreground">{pair.note}</p>
                        </div>
                        <div className="grid gap-3 xl:grid-cols-2">
                            <Code label="Laravel PHP" code={pair.php} language="php" />
                            <Code label="Laravel for Rust" code={pair.rust} language="rust" />
                        </div>
                    </article>
                ))}
            </section>

            <section className="grid gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">Feature by feature</h2>
                    <div className="relative">
                        <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                        <Input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Filter features…"
                            aria-label="Filter features"
                            className="w-56 bg-card pl-9"
                        />
                    </div>
                </div>

                {areas.length === 0 && <p className="text-sm text-muted-foreground">No features match.</p>}

                {areas.map(({ area, rows }) => (
                    <div key={area} className="overflow-x-auto rounded-xl border bg-card shadow-sm">
                        <Table className="w-full min-w-[820px] table-fixed text-sm">
                            <colgroup>
                                <col className="w-[20%]" />
                                <col className="w-[14%]" />
                                <col className="w-[33%]" />
                                <col className="w-[33%]" />
                            </colgroup>
                            <TableHeader className="bg-muted/40 text-xs">
                                <TableRow>
                                    <TableHead className="px-4 py-2 font-semibold text-foreground">{area}</TableHead>
                                    <TableHead className="px-4 py-2 font-medium">Verdict</TableHead>
                                    <TableHead className="px-4 py-2 font-medium">Laravel PHP</TableHead>
                                    <TableHead className="px-4 py-2 font-medium">Laravel for Rust</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.map((row) => (
                                    <TableRow key={row.feature} className="align-top">
                                        <TableCell className="px-4 py-3 font-medium whitespace-normal">
                                            {row.feature}
                                        </TableCell>
                                        <TableCell className="px-4 py-3">
                                            <VerdictBadge verdict={row.verdict} />
                                        </TableCell>
                                        <Cell
                                            text={row.php}
                                            href={row.phpDoc && `https://laravel.com/docs/13.x/${row.phpDoc}`}
                                        />
                                        <Cell
                                            text={row.rust}
                                            href={row.rustDoc && `https://laravel.com/rust/docs/${row.rustDoc}`}
                                        />
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                ))}

                <p className="text-xs text-muted-foreground">
                    “Missing” means it wasn’t found in the installed version’s docs or source. A Rust crate may still
                    cover it.{' '}
                    <Link href="/learn" className="inline-flex items-center gap-1 underline">
                        See what Shipyard uses <ArrowRight className="size-3" />
                    </Link>
                </p>
            </section>
        </>
    );
}

function VerdictBadge({ verdict }: { verdict: Verdict }) {
    return (
        <Badge variant="secondary" className={tone[verdict]}>
            {verdicts[verdict].label}
        </Badge>
    );
}

function Cell({ text, href }: { text: string; href?: string }) {
    return (
        <TableCell className="px-4 py-3 whitespace-normal text-muted-foreground">
            {renderInlineCode(text)}{' '}
            {href && (
                <a href={href} target="_blank" rel="noreferrer" className="text-xs whitespace-nowrap underline">
                    Docs
                </a>
            )}
        </TableCell>
    );
}

function Code({ label, code, language }: { label: string; code: string; language: string }) {
    return (
        <div className="min-w-0 overflow-hidden rounded-lg bg-zinc-950 text-zinc-100">
            <p className="border-b border-zinc-800 px-3 py-1.5 text-xs text-zinc-400">{label}</p>
            <pre className="overflow-x-auto p-3 text-xs leading-relaxed">
                <code>{highlight(code, language)}</code>
            </pre>
        </div>
    );
}
