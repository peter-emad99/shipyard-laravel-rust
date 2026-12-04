import { ArrowLeft, ArrowRight, Eye } from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
import { CodeBlock, renderInlineCode } from '@/learn/CodeDrawer';
import { lessonUrl, outline } from '@/learn/outline';
import { type Tour, tours } from '@/learn/tours';
import { useUrlTab } from '@/learn/useUrlTab';
import { cn } from 'cn';

const ids = tours.map((tour) => tour.id);

/** Guided walks through one real request, with a question at each stop. */
export default function RustTours() {
    const [current, setCurrent] = useUrlTab(ids, ids[0], 'tour');
    const tour = tours.find((item) => item.id === current) ?? tours[0];

    return (
        <>
            <PageHeader
                title="Code tours"
                description={
                    <span className="block max-w-3xl">
                        Follow one real request through this app, stop by stop. At each stop, read the code, answer the
                        question in your head, then reveal the answer.
                    </span>
                }
                actions={
                    <Button variant="outline" nativeButton={false} render={<PageLink href="/rust" />}>
                        All lessons
                    </Button>
                }
            />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a tour">
                {tours.map((item) => (
                    <Button
                        key={item.id}
                        variant={item.id === tour.id ? 'default' : 'outline'}
                        aria-pressed={item.id === tour.id}
                        onClick={() => setCurrent(item.id)}
                    >
                        {item.title}
                    </Button>
                ))}
            </div>
            <TourSteps key={tour.id} tour={tour} />
        </>
    );
}

function TourSteps({ tour }: { tour: Tour }) {
    const [index, setIndex] = useState(0);
    const [shown, setShown] = useState<Set<number>>(() => new Set());
    const stop = tour.stops[index];

    return (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
            <ol className="grid gap-1 text-sm lg:sticky lg:top-4">
                <li className="px-2 pb-1 text-xs text-muted-foreground">{tour.summary}</li>
                {tour.stops.map((item, position) => (
                    <li key={item.title}>
                        <button
                            type="button"
                            onClick={() => setIndex(position)}
                            aria-current={position === index ? 'step' : undefined}
                            className={cn(
                                'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-accent',
                                position === index && 'bg-accent font-medium',
                            )}
                        >
                            <span
                                className={cn(
                                    'grid size-5 shrink-0 place-items-center rounded-full border text-[11px] tabular-nums',
                                    shown.has(position) && 'border-emerald-500 bg-emerald-500 text-white',
                                )}
                            >
                                {position + 1}
                            </span>
                            {item.title}
                        </button>
                    </li>
                ))}
            </ol>

            <article className="grid grid-cols-1 gap-4 rounded-xl border bg-card p-4 shadow-sm">
                <h2 className="text-lg font-semibold">
                    {index + 1}. {stop.title}
                </h2>
                <CodeBlock codeRef={stop.ref} />
                <p className="text-sm">{renderInlineCode(stop.explain)}</p>
                <div className="grid justify-items-start gap-2 rounded-lg bg-muted/50 p-3">
                    <p className="text-sm font-medium">{renderInlineCode(stop.question)}</p>
                    {shown.has(index) ? (
                        <p className="text-sm text-muted-foreground">{renderInlineCode(stop.answer)}</p>
                    ) : (
                        <Button variant="outline" size="sm" onClick={() => setShown(new Set(shown).add(index))}>
                            <Eye /> Reveal the answer
                        </Button>
                    )}
                </div>
                {stop.lessons.length > 0 && (
                    <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        Explained in:
                        {stop.lessons.map((id) => (
                            <PageLink
                                key={id}
                                href={lessonUrl(id)}
                                className="rounded-md border px-2 py-0.5 text-foreground hover:bg-accent"
                            >
                                {outline[id as keyof typeof outline]}
                            </PageLink>
                        ))}
                    </p>
                )}
                <div className="flex items-center justify-between gap-2 border-t pt-3">
                    <Button variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>
                        <ArrowLeft /> Back
                    </Button>
                    <span className="text-xs text-muted-foreground tabular-nums">
                        Stop {index + 1} of {tour.stops.length}
                    </span>
                    <Button disabled={index === tour.stops.length - 1} onClick={() => setIndex(index + 1)}>
                        Next <ArrowRight />
                    </Button>
                </div>
            </article>
        </div>
    );
}
