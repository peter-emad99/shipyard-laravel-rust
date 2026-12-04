import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowRightLeft,
    BookOpen,
    Code2,
    FileCode,
    GraduationCap,
    Lightbulb,
    Layers,
    LayoutGrid,
    Search,
} from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { renderInlineCode } from '@/learn/CodeDrawer';
import { course } from '@/learn/course';
import { useLearning } from '@/learn/LearningContext';
import { lessons } from '@/learn/lessons';
import { type FeatureRow, featureMatrix, type Topic, topicById, topics } from '@/learn/registry';
import { featuresIn, type Scope, scopeById, scopes, topicsIn } from '@/learn/scopes';
import { cn } from 'cn';

type Side = 'All' | 'Laravel' | 'Inertia';

export default function LearnIndex() {
    const { enabled, toggle } = useLearning();
    const { url } = usePage();
    const [side, setSide] = useState<Side>('All');
    const [query, setQuery] = useState('');

    const params = new URLSearchParams(url.split('?')[1]);
    const scope = scopeById.get(params.get('scope') ?? '');

    const choose = (id?: string) =>
        router.replace({
            url: id ? `/learn?scope=${id}` : '/learn',
            preserveState: true,
            preserveScroll: true,
        });

    const matches = (...text: string[]) => text.join(' ').toLowerCase().includes(query.trim().toLowerCase());

    const shownTopics = (scope ? topicsIn(scope) : topics).filter(
        (topic) =>
            (side === 'All' || topic[side === 'Laravel' ? 'laravel' : 'inertia'].length > 0) &&
            matches(topic.title, topic.summary, topic.area, ...topic.laravel, ...topic.inertia),
    );
    const rows = (scope ? featuresIn(scope) : featureMatrix).filter(
        (row) => (side === 'All' || row.side === side) && matches(row.feature, row.how, row.category),
    );
    const groups = scope
        ? [{ title: 'What to study', topics: shownTopics }]
        : [...new Set(shownTopics.map((topic) => topic.area))].map((area) => ({
              title: area,
              topics: shownTopics.filter((topic) => topic.area === area),
          }));

    return (
        <>
            <PageHeader
                title={
                    <span className="inline-flex items-center gap-2">
                        <GraduationCap className="size-7 text-violet-600" /> Learning hub
                    </span>
                }
                description={
                    <span className="block max-w-2xl">
                        Pick a part of the architecture to see how it works in Shipyard, which features belong to it,
                        and the code behind each one.
                    </span>
                }
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button nativeButton={false} render={<PageLink href="/rust" />}>
                            <Lightbulb /> {course.title}
                        </Button>
                        <Button variant="outline" nativeButton={false} render={<PageLink href="/learn/inertia" />}>
                            <Layers /> Inertia, concept by concept
                        </Button>
                        <Button variant="outline" nativeButton={false} render={<PageLink href="/compare" />}>
                            <ArrowRightLeft /> Compare with Laravel PHP
                        </Button>
                    </div>
                }
            />

            <nav aria-label="Scopes" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                <ScopeButton
                    icon={LayoutGrid}
                    title="Everything"
                    count={topics.length}
                    active={!scope}
                    onClick={() => choose()}
                />
                {scopes.map((item) => (
                    <ScopeButton
                        key={item.id}
                        icon={item.icon}
                        title={item.title}
                        count={topicsIn(item).length}
                        active={item === scope}
                        onClick={() => choose(item.id)}
                    />
                ))}
            </nav>

            {scope ? (
                <ScopeIntro scope={scope} />
            ) : (
                <>
                    <section className="grid gap-4 md:grid-cols-3">
                        <HowTo step="1" title="Pick a scope">
                            Start with “Controllers” or “Database queries” above. Each scope explains its job, then
                            lists everything in the app that belongs to it.
                        </HowTo>
                        <HowTo step="2" title="Open the code">
                            “Show the code” explains the part and shows the real source. Queries also get a step-by-step
                            lesson with the SQL they run.
                        </HowTo>
                        <HowTo step="3" title="See it in place">
                            Learning mode puts a badge on every explained part of the app.{' '}
                            <Button variant="link" className="h-auto p-0" onClick={toggle}>
                                It’s {enabled ? 'on' : 'off'}: turn it {enabled ? 'off' : 'on'}
                            </Button>
                        </HowTo>
                    </section>
                    <Architecture />
                </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <ToggleGroup
                    variant="outline"
                    spacing={0}
                    value={[side]}
                    onValueChange={(value) => {
                        const next = value[0];
                        if (next) setSide(next as Side);
                    }}
                    aria-label="Framework"
                    className="bg-card"
                >
                    {(['All', 'Laravel', 'Inertia'] as const).map((value) => (
                        <ToggleGroupItem key={value} value={value} className="px-3">
                            {value}
                        </ToggleGroupItem>
                    ))}
                </ToggleGroup>
                <div className="relative w-full sm:w-72">
                    <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={scope ? `Search in ${scope.title}` : 'Search everything'}
                        aria-label="Search topics and features"
                        className="bg-card pl-9"
                    />
                </div>
            </div>

            {shownTopics.length + rows.length === 0 && (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyTitle>Nothing matches</EmptyTitle>
                        <EmptyDescription>Try another word, or choose “Everything”.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            )}

            {groups.map(
                (group) =>
                    group.topics.length > 0 && (
                        <section key={group.title} className="grid grid-cols-1 gap-3">
                            <h2 className="text-lg font-semibold">{group.title}</h2>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                                {group.topics.map((topic) => (
                                    <TopicCard key={topic.id} topic={topic} />
                                ))}
                            </div>
                        </section>
                    ),
            )}

            {rows.length > 0 && <FeatureTable rows={rows} />}
        </>
    );
}

function ScopeButton({
    icon: Icon,
    title,
    count,
    active,
    onClick,
}: {
    icon: Scope['icon'];
    title: string;
    count: number;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <Button
            variant={active ? 'default' : 'outline'}
            aria-pressed={active}
            onClick={onClick}
            className="h-auto justify-start py-2.5 text-left whitespace-normal"
        >
            <Icon />
            <span className="flex-1">{title}</span>
            <span className="text-xs tabular-nums opacity-70">{count}</span>
        </Button>
    );
}

function ScopeIntro({ scope }: { scope: Scope }) {
    return (
        <section className="grid gap-4 rounded-xl border bg-card p-5 shadow-sm">
            <div className="grid gap-1">
                <h2 className="text-lg font-semibold">{scope.title}</h2>
                <p className="max-w-3xl text-sm text-muted-foreground">{renderInlineCode(scope.summary)}</p>
            </div>
            <ol className="flex flex-wrap items-center gap-1.5 text-sm">
                {scope.flow.map((step, index) => (
                    <li key={step} className="flex items-center gap-1.5">
                        <span className="rounded-lg border bg-muted/40 px-3 py-1.5">{renderInlineCode(step)}</span>
                        {index < scope.flow.length - 1 && (
                            <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                        )}
                    </li>
                ))}
            </ol>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <FileCode className="size-4" /> Start reading at
                {scope.files.map((file) => (
                    <code key={file} className="rounded bg-muted px-1.5 py-0.5 break-all">
                        {file}
                    </code>
                ))}
            </div>
        </section>
    );
}

function TopicCard({ topic }: { topic: Topic }) {
    const { open } = useLearning();

    return (
        <article className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
                <h3 className="font-medium">{topic.title}</h3>
                {lessons[topic.id] && (
                    <Badge variant="outline" className="shrink-0">
                        <BookOpen /> Lesson
                    </Badge>
                )}
            </div>
            <p className="line-clamp-4 text-sm text-muted-foreground">
                {renderInlineCode(lessons[topic.id]?.question ?? topic.summary)}
            </p>
            <div className="flex flex-wrap gap-1">
                {topic.laravel.slice(0, 4).map((item) => (
                    <Badge key={item} variant="secondary" className={tones.Laravel}>
                        {item}
                    </Badge>
                ))}
                {topic.inertia.slice(0, 3).map((item) => (
                    <Badge key={item} variant="secondary" className={tones.Inertia}>
                        {item}
                    </Badge>
                ))}
            </div>
            <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={() => open(topic.id)}>
                    <Code2 /> {lessons[topic.id] ? 'Study it' : 'Show the code'}
                </Button>
                {topic.page && (
                    <Button variant="ghost" size="sm" nativeButton={false} render={<Link href={topic.page} />}>
                        See it live <ArrowRight />
                    </Button>
                )}
            </div>
        </article>
    );
}

function FeatureTable({ rows }: { rows: FeatureRow[] }) {
    const { open } = useLearning();

    return (
        <section className="grid grid-cols-1 gap-3">
            <div>
                <h2 className="text-lg font-semibold">Feature matrix</h2>
                <p className="text-sm text-muted-foreground">
                    {rows.length} {rows.length === 1 ? 'feature' : 'features'}, with how and where each one is used.
                </p>
            </div>
            <div className="rounded-xl border bg-card shadow-sm">
                <Table className="min-w-[760px]">
                    <TableHeader>
                        <TableRow>
                            <TableHead className="pl-4">Feature</TableHead>
                            <TableHead>From</TableHead>
                            <TableHead>How Shipyard uses it</TableHead>
                            <TableHead>Where</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map((row) => (
                            <TableRow key={`${row.side}-${row.feature}`} className="align-top *:whitespace-normal">
                                <TableCell className="pl-4 align-top">
                                    <span className="font-medium">{row.feature}</span>
                                    <span className="block text-xs text-muted-foreground">{row.category}</span>
                                </TableCell>
                                <TableCell className="align-top">
                                    <SideBadge side={row.side} />
                                </TableCell>
                                <TableCell className="align-top text-muted-foreground">{row.how}</TableCell>
                                <TableCell className="align-top">
                                    <div className="flex flex-wrap gap-1">
                                        {row.topics.map((id) => (
                                            <Button
                                                key={id}
                                                variant="outline"
                                                size="sm"
                                                className="h-auto py-1 text-left text-xs whitespace-normal"
                                                onClick={() => open(id)}
                                            >
                                                <Code2 className="text-violet-600" /> {topicById.get(id)?.title}
                                            </Button>
                                        ))}
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </section>
    );
}

const tones = {
    Laravel: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
    Inertia: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
};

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
        <Badge variant="secondary" className={tones[side]}>
            {side}
        </Badge>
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
                    { side: 'Inertia', label: 'Errors or toast', detail: 'optimistic props kept or undone' },
                ]}
            />
            <Flow
                title="A real-time update"
                steps={[
                    { side: 'Laravel', label: 'Updated<Task>', detail: 'model event' },
                    { side: 'Laravel', label: 'Listener', detail: 'records it, sends TaskChanged' },
                    { side: 'Laravel', label: 'Queue → Reverb', detail: 'projects.{id} + tasks.{id}' },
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
