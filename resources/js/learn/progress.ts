import { useCallback, useEffect, useState } from 'react';

import { outline } from './outline';

export type Status = 'new' | 'learning' | 'review' | 'mastered';

export const statuses: { id: Status; label: string }[] = [
    { id: 'new', label: 'Not started' },
    { id: 'learning', label: 'Learning' },
    { id: 'review', label: 'Review needed' },
    { id: 'mastered', label: 'Mastered' },
];

export interface LessonProgress {
    status: Status;
    /** How sure you feel, from 1 to 5. */
    confidence?: number;
    /** The lesson in your own words, written from memory. */
    note?: string;
    /** The last day you opened it, as YYYY-MM-DD. */
    seen?: string;
}

export interface Progress {
    lessons: Record<string, LessonProgress>;
    last?: { id: string; tab: string };
}

const STORAGE_KEY = 'shipyard.progress';
const OLD_KEY = 'shipyard.lessons';
/** The sidebar and the page both show progress. */
const CHANGED = 'shipyard:progress';
const REVIEW_AFTER_DAYS = 7;

const empty: Progress = { lessons: {} };
const today = () => new Date().toISOString().slice(0, 10);

function read(): Progress {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved) as Progress;
            return parsed && typeof parsed.lessons === 'object' ? parsed : empty;
        }
        // The first version only kept a list of finished lessons.
        const finished: unknown = JSON.parse(localStorage.getItem(OLD_KEY) ?? '[]');
        if (!Array.isArray(finished)) return empty;
        return {
            lessons: Object.fromEntries(
                finished.filter((id) => typeof id === 'string').map((id: string) => [id, { status: 'mastered' }]),
            ),
        };
    } catch {
        return empty;
    }
}

function write(progress: Progress) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
        window.dispatchEvent(new Event(CHANGED));
    } catch {
        // Storage can be unavailable (private mode); progress still shows for this visit.
    }
}

/** A mastered lesson you weren’t sure about, or haven’t opened for a week, comes back for review. */
export function statusOf(lesson: LessonProgress | undefined): Status {
    if (!lesson) return 'new';
    if (lesson.status !== 'mastered') return lesson.status;
    const unsure = lesson.confidence !== undefined && lesson.confidence <= 3;
    const stale = lesson.seen !== undefined && daysSince(lesson.seen) >= REVIEW_AFTER_DAYS;
    return unsure || stale ? 'review' : 'mastered';
}

function daysSince(day: string): number {
    return Math.floor((Date.parse(today()) - Date.parse(day)) / 86_400_000);
}

/** Kept in this browser only, so guests have it too. Empty on the server and while hydrating. */
export function useProgress() {
    const [progress, setProgress] = useState<Progress>(empty);

    useEffect(() => {
        const update = () => setProgress(read());
        update();
        window.addEventListener(CHANGED, update);
        return () => window.removeEventListener(CHANGED, update);
    }, []);

    const save = useCallback((change: (current: Progress) => Progress) => {
        const next = change(read());
        setProgress(next);
        write(next);
    }, []);

    const update = useCallback(
        (id: string, patch: Partial<LessonProgress>) =>
            save((current) => ({
                ...current,
                lessons: {
                    ...current.lessons,
                    [id]: {
                        ...current.lessons[id],
                        status: patch.status ?? current.lessons[id]?.status ?? 'learning',
                        ...patch,
                    },
                },
            })),
        [save],
    );

    /** Opening a lesson starts it, and remembers where you were. */
    const visit = useCallback(
        (id: string, tab: string) =>
            save((current) => {
                const lesson = current.lessons[id];
                return {
                    last: { id, tab },
                    lessons: {
                        ...current.lessons,
                        [id]: { ...lesson, status: lesson?.status ?? 'learning', seen: today() },
                    },
                };
            }),
        [save],
    );

    const status = useCallback((id: string) => statusOf(progress.lessons[id]), [progress]);

    return { progress, status, update, visit };
}

/** Markdown to paste into notes or to a tutor: where you are, and what you wrote. */
export function sessionNote(progress: Progress, only?: string): string {
    const ids = only ? [only] : Object.keys(outline);
    const lines = ['# Learn Rust: where I am', ''];
    for (const id of ids) {
        const lesson = progress.lessons[id];
        const label = statuses.find((status) => status.id === statusOf(lesson))?.label;
        const sure = lesson?.confidence ? `, confidence ${lesson.confidence}/5` : '';
        lines.push(`## ${outline[id as keyof typeof outline]}`, `${label}${sure}`);
        if (lesson?.note?.trim()) lines.push('', lesson.note.trim());
        lines.push('');
    }
    return lines.join('\n');
}
