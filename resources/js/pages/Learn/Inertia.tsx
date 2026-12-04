import { router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CircleCheck,
    CircleDashed,
    CircleDot,
    Code2,
    ExternalLink,
    FileCode,
    GraduationCap,
    LayoutGrid,
    Lightbulb,
    Search,
} from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { CodeBlock, learningDrawer, renderInlineCode } from '@/learn/CodeDrawer';
import {
    featuresOf,
    type FeatureStatus,
    INERTIA_DOCS,
    type InertiaConcept,
    inertiaConcepts,
    type InertiaLayer,
    layerById,
    layers,
    type SectionId,
    type Usage,
    usageOf,
} from '@/learn/inertia';
import { useLearning } from '@/learn/LearningContext';
import { topicById } from '@/learn/registry';
import { cn } from 'cn';

type Filter = 'all' | Usage;

const usage: Record<Usage, { label: string; icon: typeof CircleCheck; tone: string; bar: string }> = {
    used: {
        label: 'Used',
        icon: CircleCheck,
        tone: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
        bar: 'bg-emerald-500',
    },
    partly: {
        label: 'Partly used',
        icon: CircleDot,
        tone: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
        bar: 'bg-amber-400',
    },
    unused: {
        label: 'Not used',
        icon: CircleDashed,
        tone: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
        bar: 'bg-zinc-300 dark:bg-zinc-600',
    },
};

const featureTone: Record<FeatureStatus, { label: string; tone: string }> = {
    used: { label: 'Used', tone: usage.used.tone },
    idea: { label: 'Could use', tone: usage.partly.tone },
    skipped: { label: 'Not needed here', tone: usage.unused.tone },
};

export default function LearnInertia() {
    const { url } = usePage();
    const [filter, setFilter] = useState<Filter>('all');
    const [query, setQuery] = useState('');
    const [openId, setOpenId] = useState<string | null>(null);

    const layer = layerById.get(new URLSearchParams(url.split('?')[1]).get('layer') as SectionId);

    const choose = (id?: string) =>
        router.replace({
            url: id ? `/learn/inertia?layer=${id}` : '/learn/inertia',
            preserveState: true,
            preserveScroll: true,
        });

    const needle = query.trim().toLowerCase();
    const inLayer = inertiaConcepts.filter((concept) => !layer || concept.section === layer.id);
    const shown = inLayer.filter(
        (concept) =>
            (filter === 'all' || usageOf(concept) === filter) &&
            [
                concept.title,
                concept.idea,
                concept.shipyard ?? '',
                ...concept.uses,
                ...(concept.unused ?? []).map((item) => item.part),
            ]
                .join(' ')
                .toLowerCase()
                .includes(needle),
    );
    const rows = inLayer
        .filter((concept) => filter === 'all' || usageOf(concept) === filter)
        .flatMap(featuresOf)
        .filter((row) => [row.feature, row.concept.title, row.note ?? ''].join(' ').toLowerCase().includes(needle));
    const groups = layer
        ? [{ layer, concepts: shown }]
        : layers.map((item) => ({ layer: item, concepts: shown.filter((concept) => concept.section === item.id) }));

    const open = openId ? inertiaConcepts.find((concept) => concept.id === openId) : undefined;

    return (
        <>
            <PageHeader
                title={
                    <span className="inline-flex items-center gap-2">
                        <GraduationCap className="size-7 text-violet-600" /> Inertia, concept by concept
                    </span>
                }
                description={
                    <span className="block max-w-2xl">
                        Every idea in the Inertia v3 docs, including the ones tucked inside other pages. Pick a layer to
                        see what it does, which features Shipyard uses, and what we could still use.
                    </span>
                }
                actions={
                    <Button variant="outline" nativeButton={false} render={<PageLink href="/learn" />}>
                        Back to the Learning hub
                    </Button>
                }
            />

            <nav aria-label="Layers" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                <LayerButton
                    icon={LayoutGrid}
                    title="Everything"
                    concepts={inertiaConcepts}
                    active={!layer}
                    onClick={() => choose()}
                />
                {layers.map((item) => (
                    <LayerButton
                        key={item.id}
                        icon={item.icon}
                        title={item.title}
                        concepts={inertiaConcepts.filter((concept) => concept.section === item.id)}
                        active={item === layer}
                        onClick={() => choose(item.id)}
                    />
                ))}
            </nav>

            {layer ? <LayerIntro layer={layer} /> : <Overview />}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <ToggleGroup
                    variant="outline"
                    spacing={0}
                    value={[filter]}
                    onValueChange={(value) => {
                        const next = value[0];
                        if (next) setFilter(next as Filter);
                    }}
                    aria-label="Usage"
                    className="bg-card"
                >
                    <ToggleGroupItem value="all" className="px-3">
                        All
                    </ToggleGroupItem>
                    {(Object.keys(usage) as Usage[]).map((key) => (
                        <ToggleGroupItem key={key} value={key} className="px-3">
                            {usage[key].label}{' '}
                            <span className="text-xs tabular-nums opacity-70">
                                {inLayer.filter((concept) => usageOf(concept) === key).length}
                            </span>
                        </ToggleGroupItem>
                    ))}
                </ToggleGroup>
                <div className="relative w-full sm:w-72">
                    <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={layer ? `Search in ${layer.title}` : 'Search concepts and features'}
                        aria-label="Search concepts and features"
                        className="bg-card pl-9"
                    />
                </div>
            </div>

            {shown.length + rows.length === 0 && (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyTitle>Nothing matches</EmptyTitle>
                        <EmptyDescription>Try another word, or choose “Everything”.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            )}

            {groups.map(
                (group) =>
                    group.concepts.length > 0 && (
                        <section key={group.layer.id} className="grid grid-cols-1 gap-3">
                            <h2 className="flex items-center gap-2 text-lg font-semibold">
                                <group.layer.icon className="size-5 text-violet-600" /> {group.layer.title}
                            </h2>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                                {group.concepts.map((concept) => (
                                    <ConceptCard
                                        key={concept.id}
                                        concept={concept}
                                        onOpen={() => setOpenId(concept.id)}
                                    />
                                ))}
                            </div>
                        </section>
                    ),
            )}

            {rows.length > 0 && <FeatureIndex rows={rows} onOpen={setOpenId} />}

            <ConceptDrawer concept={open} onClose={() => setOpenId(null)} />
        </>
    );
}

function LayerButton({
    icon: Icon,
    title,
    concepts,
    active,
    onClick,
}: {
    icon: InertiaLayer['icon'];
    title: string;
    concepts: InertiaConcept[];
    active: boolean;
    onClick: () => void;
}) {
    const count = (key: Usage) => concepts.filter((concept) => usageOf(concept) === key).length;

    return (
        <Button
            variant={active ? 'default' : 'outline'}
            aria-pressed={active}
            onClick={onClick}
            className="h-auto flex-col items-stretch gap-1.5 py-2.5 text-left whitespace-normal"
        >
            <span className="flex items-center gap-2">
                <Icon />
                <span className="flex-1">{title}</span>
                <span className="text-xs tabular-nums opacity-70">{concepts.length}</span>
            </span>
            <CoverageBar used={count('used')} partly={count('partly')} unused={count('unused')} thin />
        </Button>
    );
}

function CoverageBar({ used, partly, unused, thin }: { used: number; partly: number; unused: number; thin?: boolean }) {
    return (
        <span className={cn('flex overflow-hidden rounded-full bg-muted', thin ? 'h-1' : 'h-2.5')} aria-hidden>
            <span className={usage.used.bar} style={{ flex: used }} />
            <span className={usage.partly.bar} style={{ flex: partly }} />
            <span className={usage.unused.bar} style={{ flex: unused }} />
        </span>
    );
}

function Overview() {
    const count = (key: Usage) => inertiaConcepts.filter((concept) => usageOf(concept) === key).length;
    const features = inertiaConcepts.flatMap(featuresOf);

    return (
        <section className="grid gap-4 rounded-xl border bg-card p-5 shadow-sm">
            <div className="grid gap-1">
                <h2 className="text-lg font-semibold">How Shipyard covers Inertia</h2>
                <p className="max-w-3xl text-sm text-muted-foreground">
                    {inertiaConcepts.length} concepts in {layers.length} layers: <strong>{count('used')}</strong> used
                    fully, <strong>{count('partly')}</strong> in part, <strong>{count('unused')}</strong> not used. Of{' '}
                    {features.length} individual features, {features.filter((row) => row.status === 'used').length} are
                    in the code; the rest say why they aren’t.
                </p>
            </div>
            <CoverageBar used={count('used')} partly={count('partly')} unused={count('unused')} />
            <Flow steps={layers[0].flow} />
        </section>
    );
}

function LayerIntro({ layer }: { layer: InertiaLayer }) {
    return (
        <section className="grid gap-4 rounded-xl border bg-card p-5 shadow-sm">
            <div className="grid gap-1">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                    <layer.icon className="size-5 text-violet-600" /> {layer.title}
                </h2>
                <p className="max-w-3xl text-sm text-muted-foreground">{renderInlineCode(layer.summary)}</p>
            </div>
            <Flow steps={layer.flow} />
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <FileCode className="size-4" /> Start reading at
                {layer.files.map((file) => (
                    <code key={file} className="rounded bg-muted px-1.5 py-0.5 break-all">
                        {file}
                    </code>
                ))}
            </div>
        </section>
    );
}

function Flow({ steps }: { steps: string[] }) {
    return (
        <ol className="flex flex-wrap items-center gap-1.5 text-sm">
            {steps.map((step, index) => (
                <li key={step} className="flex items-center gap-1.5">
                    <span className="rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 dark:border-violet-900 dark:bg-violet-950/40">
                        {renderInlineCode(step)}
                    </span>
                    {index < steps.length - 1 && <ArrowRight className="size-4 shrink-0 text-muted-foreground" />}
                </li>
            ))}
        </ol>
    );
}

function StatusBadge({ concept }: { concept: InertiaConcept }) {
    const state = usage[usageOf(concept)];

    return (
        <Badge variant="secondary" className={cn('shrink-0', state.tone)}>
            <state.icon /> {state.label}
        </Badge>
    );
}

function ConceptCard({ concept, onOpen }: { concept: InertiaConcept; onOpen: () => void }) {
    const unused = concept.unused ?? [];

    return (
        <article id={concept.id} className="flex scroll-mt-20 flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
                <h3 className="font-medium">{concept.title}</h3>
                <StatusBadge concept={concept} />
            </div>
            <p className="line-clamp-3 text-sm text-muted-foreground">{renderInlineCode(concept.idea)}</p>
            <div className="flex flex-wrap gap-1">
                {concept.uses.slice(0, 5).map((item) => (
                    <Badge key={item} variant="secondary" className={featureTone.used.tone}>
                        {item}
                    </Badge>
                ))}
                {concept.uses.length > 5 && <Badge variant="outline">+{concept.uses.length - 5}</Badge>}
                {unused.map((item) => (
                    <Badge
                        key={item.part}
                        variant="outline"
                        className="border-dashed text-muted-foreground"
                        title={item.reason ?? item.idea}
                    >
                        {renderInlineCode(item.part)}
                    </Badge>
                ))}
            </div>
            <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={onOpen}>
                    <Code2 /> {concept.refs.length ? 'Study it' : 'How we could use it'}
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    nativeButton={false}
                    render={<a href={`${INERTIA_DOCS}/${concept.docs}`} target="_blank" rel="noreferrer" />}
                >
                    Docs <ExternalLink />
                </Button>
            </div>
        </article>
    );
}

function FeatureIndex({ rows, onOpen }: { rows: ReturnType<typeof featuresOf>; onOpen: (id: string) => void }) {
    return (
        <section className="grid grid-cols-1 gap-3">
            <div>
                <h2 className="text-lg font-semibold">Feature index</h2>
                <p className="text-sm text-muted-foreground">
                    {rows.length} {rows.length === 1 ? 'feature' : 'features'}, one per row: what Shipyard uses, and
                    what it doesn’t and why.
                </p>
            </div>
            <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
                <Table className="min-w-[760px]">
                    <TableHeader>
                        <TableRow>
                            <TableHead className="pl-4">Feature</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Concept</TableHead>
                            <TableHead>Note</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map((row) => (
                            <TableRow
                                key={`${row.concept.id}-${row.status}-${row.feature}`}
                                className="align-top *:whitespace-normal"
                            >
                                <TableCell className="pl-4 font-medium">{renderInlineCode(row.feature)}</TableCell>
                                <TableCell>
                                    <Badge variant="secondary" className={featureTone[row.status].tone}>
                                        {featureTone[row.status].label}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-auto py-1 text-left text-xs whitespace-normal"
                                        onClick={() => onOpen(row.concept.id)}
                                    >
                                        <Code2 className="text-violet-600" /> {row.concept.title}
                                    </Button>
                                    <span className="mt-1 block text-xs text-muted-foreground">
                                        {layerById.get(row.concept.section)?.title}
                                    </span>
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                    {row.note && renderInlineCode(row.note)}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </section>
    );
}

function ConceptDrawer({ concept, onClose }: { concept?: InertiaConcept; onClose: () => void }) {
    const { open } = useLearning();

    return (
        <Sheet open={concept !== undefined} onOpenChange={(next) => !next && onClose()}>
            <SheetContent className={learningDrawer}>
                {concept && (
                    <>
                        <SheetHeader className="border-b px-6 py-4">
                            <SheetDescription className="text-xs font-medium tracking-wide text-violet-600 uppercase dark:text-violet-300">
                                Inertia · {layerById.get(concept.section)?.title}
                            </SheetDescription>
                            <SheetTitle className="flex items-start justify-between gap-3 text-lg">
                                {concept.title} <StatusBadge concept={concept} />
                            </SheetTitle>
                        </SheetHeader>
                        <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-6 py-5 text-sm">
                            <section className="grid gap-1">
                                <h3 className="text-xs font-semibold text-muted-foreground">The idea</h3>
                                <p>{renderInlineCode(concept.idea)}</p>
                            </section>

                            {concept.shipyard && (
                                <section className="grid gap-2 rounded-lg border-l-2 border-violet-500 bg-violet-50/60 px-3 py-2 dark:bg-violet-950/30">
                                    <h3 className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                                        In Shipyard
                                    </h3>
                                    <p>{renderInlineCode(concept.shipyard)}</p>
                                    <div className="flex flex-wrap gap-1">
                                        {concept.uses.map((item) => (
                                            <Badge key={item} variant="secondary" className={featureTone.used.tone}>
                                                {item}
                                            </Badge>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {(concept.unused ?? []).length > 0 && (
                                <section className="grid gap-1.5">
                                    <h3 className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                                        <Lightbulb className="size-3.5" />{' '}
                                        {concept.refs.length ? 'Not used' : 'How we could use it'}
                                    </h3>
                                    <ul className="grid gap-1.5">
                                        {concept.unused?.map((item) => (
                                            <li key={item.part} className="grid gap-1 rounded-lg bg-muted/50 px-3 py-2">
                                                <p>
                                                    <span className="font-medium">{renderInlineCode(item.part)}</span>
                                                    <span className="text-muted-foreground">
                                                        : {renderInlineCode(item.idea)}
                                                    </span>
                                                </p>
                                                {item.reason && (
                                                    <p className="text-xs">
                                                        <span className="font-medium">Why not here:</span>{' '}
                                                        <span className="text-muted-foreground">
                                                            {renderInlineCode(item.reason)}
                                                        </span>
                                                    </p>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            )}

                            {concept.phpOnly && (
                                <p className="text-xs text-muted-foreground">
                                    <span className="font-medium">Laravel PHP only:</span>{' '}
                                    {renderInlineCode(concept.phpOnly)}
                                </p>
                            )}

                            {concept.refs.map((ref) => (
                                <CodeBlock key={`${ref.path}:${ref.anchor}:${ref.nth ?? 1}`} codeRef={ref} />
                            ))}

                            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                                {concept.topics.map((id) => (
                                    <Button
                                        key={id}
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            onClose();
                                            open(id);
                                        }}
                                    >
                                        <Code2 className="text-violet-600" /> {topicById.get(id)?.title}
                                    </Button>
                                ))}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="ml-auto"
                                    nativeButton={false}
                                    render={
                                        <a href={`${INERTIA_DOCS}/${concept.docs}`} target="_blank" rel="noreferrer" />
                                    }
                                >
                                    Inertia docs <ExternalLink />
                                </Button>
                            </div>
                        </div>
                    </>
                )}
            </SheetContent>
        </Sheet>
    );
}
