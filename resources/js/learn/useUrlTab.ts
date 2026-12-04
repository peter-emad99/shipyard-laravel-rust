import { usePage } from '@inertiajs/react';
import { useCallback, useState } from 'react';

/** The open tab lives in `?tab=` (or another parameter), so a link can point at it and a reload keeps it. */
export function useUrlTab<T extends string>(tabs: readonly T[], fallback: T, param = 'tab'): [T, (tab: T) => void] {
    const { url } = usePage();
    const [tab, setTab] = useState<T>(() => {
        const wanted = new URLSearchParams(url.split('?')[1]?.split('#')[0] ?? '').get(param);
        return tabs.find((item) => item === wanted) ?? fallback;
    });

    const choose = useCallback(
        (next: T) => {
            setTab(next);
            const address = new URL(window.location.href);
            if (next === fallback) address.searchParams.delete(param);
            else address.searchParams.set(param, next);
            address.hash = '';
            // Keep Inertia's own history state; only the address changes.
            window.history.replaceState(window.history.state, '', address);
        },
        [fallback, param],
    );

    return [tab, choose];
}
