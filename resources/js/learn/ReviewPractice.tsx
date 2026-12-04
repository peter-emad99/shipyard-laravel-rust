import { Eye, EyeOff, Shuffle } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';

import { behaviour } from './behaviour';
import { renderInlineCode } from './CodeDrawer';
import { lessons } from './course';
import { Predict } from './Predict';
import { useProgress } from './progress';

type Card =
    | { key: string; lesson: string; kind: 'recall'; question: string; answer: string }
    | { key: string; lesson: string; kind: 'predict'; index: number };

const allCards: Card[] = lessons.flatMap((lesson) => [
    ...lesson.recall.map((item, index): Card => ({
        key: `${lesson.id}-r${index}`,
        lesson: lesson.id,
        kind: 'recall',
        ...item,
    })),
    ...behaviour[lesson.id].predict.map((_, index): Card => ({
        key: `${lesson.id}-p${index}`,
        lesson: lesson.id,
        kind: 'predict',
        index,
    })),
]);

function shuffled<T>(items: T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

/** Every lesson’s recall questions and predictions in one place, to answer from memory. */
export function ReviewPractice() {
    const { status } = useProgress();
    const [lesson, setLesson] = useState<string>('due');
    const [order, setOrder] = useState<string[] | null>(null);
    const [open, setOpen] = useState<Set<string>>(() => new Set());

    const due = lessons.filter((item) => status(item.id) === 'review').map((item) => item.id);

    const cards = useMemo(() => {
        const wanted = lesson === 'all' ? null : lesson === 'due' ? (due.length ? due : null) : [lesson];
        const chosen = allCards.filter((card) => !wanted || wanted.includes(card.lesson));
        if (!order) return chosen;
        return [...chosen].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
    }, [lesson, order, due]);

    const recallKeys = cards.filter((card) => card.kind === 'recall').map((card) => card.key);
    const allOpen = recallKeys.length > 0 && recallKeys.every((key) => open.has(key));

    const toggle = (key: string) => {
        const next = new Set(open);
        if (!next.delete(key)) next.add(key);
        setOpen(next);
    };

    return (
        <div className="grid grid-cols-1 gap-4">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Which lessons">
                <Filter active={lesson === 'due'} onClick={() => setLesson('due')}>
                    Review due {due.length > 0 ? `(${due.length})` : '(none yet: showing all)'}
                </Filter>
                <Filter active={lesson === 'all'} onClick={() => setLesson('all')}>
                    All lessons
                </Filter>
                {lessons.map((item, index) => (
                    <Filter key={item.id} active={lesson === item.id} onClick={() => setLesson(item.id)}>
                        {index + 1}. {item.title}
                    </Filter>
                ))}
            </div>
            <div className="flex flex-wrap gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setOrder(shuffled(allCards.map((card) => card.key)))}
                >
                    <Shuffle /> Shuffle
                </Button>
                <Button variant="outline" size="sm" onClick={() => setOpen(allOpen ? new Set() : new Set(recallKeys))}>
                    {allOpen ? <EyeOff /> : <Eye />} {allOpen ? 'Hide all answers' : 'Reveal all answers'}
                </Button>
                <span className="self-center text-sm text-muted-foreground">{cards.length} questions</span>
            </div>
            <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                {cards.map((card) => {
                    const title = lessons.find((item) => item.id === card.lesson)?.title;
                    if (card.kind === 'predict') {
                        return (
                            <div key={card.key} className="grid gap-1">
                                <p className="text-xs text-muted-foreground">{title}</p>
                                <Predict
                                    prediction={behaviour[card.lesson as keyof typeof behaviour].predict[card.index]}
                                />
                            </div>
                        );
                    }
                    return (
                        <article
                            key={card.key}
                            className="grid justify-items-start gap-2 rounded-xl border bg-card p-4 shadow-sm"
                        >
                            <p className="text-xs text-muted-foreground">{title}</p>
                            <h3 className="text-sm font-medium">{renderInlineCode(card.question)}</h3>
                            {open.has(card.key) ? (
                                <p className="text-sm text-muted-foreground">{renderInlineCode(card.answer)}</p>
                            ) : null}
                            <Button variant="outline" size="sm" onClick={() => toggle(card.key)}>
                                {open.has(card.key) ? <EyeOff /> : <Eye />}
                                {open.has(card.key) ? 'Hide' : 'Show the answer'}
                            </Button>
                        </article>
                    );
                })}
            </div>
        </div>
    );
}

function Filter({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
    return (
        <Button size="sm" variant={active ? 'default' : 'outline'} aria-pressed={active} onClick={onClick}>
            {children}
        </Button>
    );
}
