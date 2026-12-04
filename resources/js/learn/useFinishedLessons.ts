import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'shipyard.lessons';
/** The sidebar and the page both show the marks. */
const CHANGED = 'shipyard:lessons';

function read(): string[] {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
        return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
    } catch {
        return [];
    }
}

/** Kept in this browser only, so guests have it too. Empty on the server and while hydrating. */
export function useFinishedLessons() {
    const [finished, setFinished] = useState<string[]>([]);

    useEffect(() => {
        const update = () => setFinished(read());
        update();
        window.addEventListener(CHANGED, update);
        return () => window.removeEventListener(CHANGED, update);
    }, []);

    const toggle = useCallback((id: string) => {
        const saved = read();
        const next = saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id];
        setFinished(next);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            window.dispatchEvent(new Event(CHANGED));
        } catch {
            // Storage can be unavailable (private mode); the mark still shows for this visit.
        }
    }, []);

    return { finished, toggle };
}
