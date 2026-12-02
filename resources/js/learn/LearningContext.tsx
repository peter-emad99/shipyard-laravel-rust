import { router, usePage } from '@inertiajs/react';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { CodeDrawer } from './CodeDrawer';

interface LearningState {
    enabled: boolean;
    toggle: () => void;
    open: (topicId: string) => void;
}

const LearningContext = createContext<LearningState>({ enabled: false, toggle: () => {}, open: () => {} });

export const useLearning = () => useContext(LearningContext);

const STORAGE_KEY = 'shipyard.learning';

function readGuestPreference(): boolean {
    try {
        return localStorage.getItem(STORAGE_KEY) !== 'off';
    } catch {
        return true;
    }
}

export function LearningProvider({ children }: { children: ReactNode }) {
    const { auth } = usePage().props;
    const signedIn = auth.user !== null;
    const [guestEnabled, setGuestEnabled] = useState(true);
    const [topicId, setTopicId] = useState<string | null>(null);

    useEffect(() => setGuestEnabled(readGuestPreference()), []);

    const enabled = signedIn ? (auth.preferences?.learning_mode ?? true) : guestEnabled;

    const toggle = useCallback(() => {
        const next = !enabled;

        if (!signedIn) {
            setGuestEnabled(next);
            try {
                localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
            } catch {
                // Storage can be unavailable (private mode); the toggle still works for this visit.
            }
            return;
        }

        // The preference lives in a JSON column; `optimistic` flips the UI before the server replies.
        router.patch(
            '/preferences',
            { learning_mode: next },
            {
                preserveScroll: true,
                preserveState: true,
                only: ['auth'],
                optimistic: (props) => ({
                    auth: { ...props.auth, preferences: { ...props.auth.preferences!, learning_mode: next } },
                }),
            },
        );
    }, [enabled, signedIn]);

    const value = useMemo(() => ({ enabled, toggle, open: setTopicId }), [enabled, toggle]);

    return (
        <LearningContext.Provider value={value}>
            {children}
            <CodeDrawer topicId={topicId} onClose={() => setTopicId(null)} />
        </LearningContext.Provider>
    );
}
