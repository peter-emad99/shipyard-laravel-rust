import { Link } from '@inertiajs/react';
import { ArrowRight, Code2, GraduationCap, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { Input } from '@/components/ui/input';
import { renderInlineCode } from '@/learn/CodeDrawer';
import { useLearning } from '@/learn/LearningContext';
import { featureMatrix, topicById, topics } from '@/learn/registry';
import { cn } from 'cn';

type Side = 'All' | 'Laravel' | 'Inertia';

export default function LearnIndex() {
    const { open, enabled, toggle } = useLearning();
    const [side, setSide] = useState<Side>('All');
    const [query, setQuery] = useState('');

    const rows = useMemo(() => {
        const needle = query.toLowerCase();
        return featureMatrix.filter(
            (row) =>
                (side === 'All' || row.side === side) &&
                (!needle || `${row.feature} ${row.how} ${row.category}`.toLowerCase().includes(needle)),
        );
    }, [side, query]);

    const areas = useMemo(() => [...new Set(topics.map((topic) => topic.area))], []);
    const laravelCount = featureMatrix.filter((row) => row.side === 'Laravel').length;
    const inertiaCount = featureMatrix.length - laravelCount;

    return (
        <>
            <PageHeader
                title={
                    <span className="inline-flex items-center gap-2">
                        <GraduationCap className="size-7 text-violet-600" /> Learning hub
                    </span>
                }
                description="Shipyard is a real team task tracker built to exercise every major Laravel for Rust and Inertia v3 feature. This page maps each feature to the screen that uses it and the code that implements it."
            />

            <section className="grid gap-4 md:grid-cols-3">
                <HowTo step="1" title="Turn on Learning mode">
                    The switch in the sidebar outlines every annotated section with a{' '}
                    <span className="rounded-full border border-violet-300 bg-violet-50 px-1.5 text-[10px] font-semibold text-violet-700">
                        🎓 Laravel + Inertia
                    </span>{' '}
                    badge.{' '}
                    <button type="button" onClick={toggle} className="font-medium text-violet-700 underline">
                        It's {enabled ? 'on' : 'off'}: toggle it
                    </button>
                </HowTo>
                <HowTo step="2" title="Click a badge">
                    A drawer explains what that part does, lists the features it uses, and shows the{' '}
                    <strong>real source</strong>, read live from the files, with
                    <code className="mx-1">file:line</code> references and an “Open in VS Code” link.
                </HowTo>
                <HowTo step="3" title="Try the real-time bits">
                    Run <code>npm run dev</code> (server, queue worker, Reverb, scheduler, Vite), then open a project in
                    two browsers as different users and move tasks around.
                </HowTo>
            </section>

            <Architecture />

            <section className="grid gap-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-semibold">Feature matrix</h2>
                        <p className="text-sm text-muted-foreground">
                            {laravelCount} Laravel for Rust features and {inertiaCount} Inertia features, with how and
                            where each one is used.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex rounded-lg border bg-card p-0.5 text-sm">
                            {(['All', 'Laravel', 'Inertia'] as const).map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => setSide(value)}
                                    className={cn(
                                        'rounded-md px-3 py-1',
                                        side === value && 'bg-primary text-primary-foreground',
                                    )}
                                >
                                    {value}
                                </button>
                            ))}
                        </div>
                        <label className="relative">
                            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                            <Input
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Filter features…"
                                className="w-56 bg-card pl-9"
                            />
                        </label>
                    </div>
                </div>

                <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
                    <table className="w-full min-w-[760px] text-sm">
                        <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                            <tr>
                                <th className="px-4 py-2 font-medium">Feature</th>
                                <th className="px-4 py-2 font-medium">From</th>
                                <th className="px-4 py-2 font-medium">How Shipyard uses it</th>
                                <th className="px-4 py-2 font-medium">Where (click to see the code)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {rows.map((row) => (
                                <tr key={`${row.side}-${row.feature}`} className="align-top hover:bg-accent/30">
                                    <td className="px-4 py-3">
                                        <span className="font-medium">{row.feature}</span>
                                        <span className="block text-xs text-muted-foreground">{row.category}</span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <SideBadge side={row.side} />
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">{row.how}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap gap-1">
                                            {row.topics.map((id) => {
                                                const topic = topicById.get(id);
                                                if (!topic) return null;
                                                return (
                                                    <button
                                                        key={id}
                                                        type="button"
                                                        onClick={() => open(id)}
                                                        className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-left text-xs hover:border-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950"
                                                    >
                                                        <Code2 className="size-3 shrink-0 text-violet-600" />
                                                        <span className="text-muted-foreground">
                                                            {topic.area}:
                                                        </span>{' '}
                                                        {topic.title}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="grid gap-6">
                <div>
                    <h2 className="text-lg font-semibold">Walkthrough by screen</h2>
                    <p className="text-sm text-muted-foreground">
                        Every annotated part of the app, grouped by where you'll find it.
                    </p>
                </div>
                {areas.map((area) => (
                    <div key={area} className="grid gap-3">
                        <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">{area}</h3>
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {topics
                                .filter((topic) => topic.area === area)
                                .map((topic) => (
                                    <article
                                        key={topic.id}
                                        className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm"
                                    >
                                        <h4 className="font-medium">{topic.title}</h4>
                                        <p className="line-clamp-4 text-sm text-muted-foreground">
                                            {renderInlineCode(topic.summary)}
                                        </p>
                                        <div className="flex flex-wrap gap-1">
                                            {topic.laravel.slice(0, 4).map((item) => (
                                                <span
                                                    key={item}
                                                    className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] text-orange-800 dark:bg-orange-950 dark:text-orange-300"
                                                >
                                                    {item}
                                                </span>
                                            ))}
                                            {topic.inertia.slice(0, 3).map((item) => (
                                                <span
                                                    key={item}
                                                    className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] text-violet-800 dark:bg-violet-950 dark:text-violet-300"
                                                >
                                                    {item}
                                                </span>
                                            ))}
                                        </div>
                                        <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-sm">
                                            <button
                                                type="button"
                                                onClick={() => open(topic.id)}
                                                className="inline-flex items-center gap-1 font-medium text-violet-700 hover:underline dark:text-violet-300"
                                            >
                                                <Code2 className="size-4" /> Show the code
                                            </button>
                                            {topic.page && (
                                                <Link
                                                    href={topic.page}
                                                    className="inline-flex items-center gap-1 text-muted-foreground hover:underline"
                                                >
                                                    See it live <ArrowRight className="size-3.5" />
                                                </Link>
                                            )}
                                        </div>
                                    </article>
                                ))}
                        </div>
                    </div>
                ))}
            </section>
        </>
    );
}

function HowTo({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
    return (
        <div className="flex gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-violet-600 text-sm font-semibold text-white">
                {step}
            </span>
            <div className="grid gap-1">
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{children}</p>
            </div>
        </div>
    );
}

function SideBadge({ side }: { side: 'Laravel' | 'Inertia' }) {
    return (
        <span
            className={cn(
                'rounded-full px-2 py-0.5 text-xs font-medium',
                side === 'Laravel'
                    ? 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300'
                    : 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
            )}
        >
            {side}
        </span>
    );
}

function Flow({
    title,
    steps,
}: {
    title: string;
    steps: { label: string; detail: string; side: 'Laravel' | 'Inertia' | 'Browser' }[];
}) {
    const tone = {
        Laravel: 'border-orange-200 bg-orange-50 dark:border-orange-900 dark:bg-orange-950/40',
        Inertia: 'border-violet-200 bg-violet-50 dark:border-violet-900 dark:bg-violet-950/40',
        Browser: 'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900',
    };

    return (
        <div className="grid gap-2">
            <p className="text-sm font-medium">{title}</p>
            <ol className="flex flex-wrap items-stretch gap-1.5">
                {steps.map((step, index) => (
                    <li key={step.label} className="flex items-center gap-1.5">
                        <div className={cn('rounded-lg border px-3 py-2', tone[step.side])}>
                            <p className="text-xs font-semibold">{step.label}</p>
                            <p className="text-[11px] text-muted-foreground">{step.detail}</p>
                        </div>
                        {index < steps.length - 1 && <ArrowRight className="size-4 shrink-0 text-muted-foreground" />}
                    </li>
                ))}
            </ol>
        </div>
    );
}

function Architecture() {
    return (
        <section className="grid gap-5 rounded-xl border bg-card p-5 shadow-sm">
            <h2 className="text-lg font-semibold">How a request flows</h2>
            <Flow
                title="A page visit"
                steps={[
                    { side: 'Inertia', label: '<Link> click', detail: 'XHR with X-Inertia header' },
                    { side: 'Laravel', label: 'Router + middleware', detail: 'src/routes/web.rs' },
                    { side: 'Laravel', label: 'Handler', detail: 'extractors, policies, queries' },
                    { side: 'Laravel', label: 'inertia::render', detail: 'props! + shared props' },
                    { side: 'Inertia', label: 'Page component', detail: 'resources/js/pages/*.tsx' },
                ]}
            />
            <Flow
                title="A form submission"
                steps={[
                    { side: 'Inertia', label: '<Form> / useForm', detail: 'POST/PUT/PATCH/DELETE' },
                    { side: 'Laravel', label: 'Valid<Input>', detail: 'validates + authorizes' },
                    { side: 'Laravel', label: 'create! / update!', detail: 'model hooks + events' },
                    { side: 'Laravel', label: 'flash + redirect', detail: '303 back' },
                    { side: 'Inertia', label: 'Errors or toast', detail: 'per error bag' },
                ]}
            />
            <Flow
                title="A real-time update"
                steps={[
                    { side: 'Laravel', label: 'Updated<Task>', detail: 'model event' },
                    { side: 'Laravel', label: 'Listener', detail: 'dispatches TaskChanged' },
                    { side: 'Laravel', label: 'Queue → Reverb', detail: 'private projects.{id}' },
                    { side: 'Browser', label: 'Echo', detail: 'WebSocket message' },
                    { side: 'Inertia', label: 'Live prop reload', detail: 'only: ["tasks"]' },
                ]}
            />
            <Flow
                title="A long-running process"
                steps={[
                    { side: 'Laravel', label: 'Status → Review', detail: 'actions::tasks::changed' },
                    { side: 'Laravel', label: 'ReviewTask workflow', detail: 'notifies owner' },
                    { side: 'Laravel', label: 'wait_for(token)', detail: 'suspended for up to 3 days' },
                    { side: 'Laravel', label: 'workflow::resume', detail: 'owner submits decision' },
                    { side: 'Laravel', label: 'Steps continue', detail: 'complete / send back' },
                ]}
            />
        </section>
    );
}
