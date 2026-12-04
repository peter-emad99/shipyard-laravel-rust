import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/react';
import { echo } from '@inertiajs/react/echo';
import { configureEcho } from '@laravel/echo-react';
import { toast } from 'sonner';

import AppLayout from './layouts/AppLayout';
import GuestLayout from './layouts/GuestLayout';

// Live props and presence channels need Reverb. Without a key the app still works, just not in real time.
const realtime = Boolean(import.meta.env.VITE_REVERB_APP_KEY);

if (realtime && typeof window !== 'undefined') {
    configureEcho({
        broadcaster: 'reverb',
        namespace: false,
    });
}

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#7c3aed',
    },
    // A default layout per page name; Inertia keeps it mounted between visits (persistent layout).
    layout: (name) => {
        if (name === 'Welcome' || name === 'Error') return undefined;
        if (name.startsWith('auth/')) return GuestLayout;
        return AppLayout;
    },
    defaults: {
        prefetch: { cacheFor: '30s', hoverDelay: 75 },
        // Full page-to-page navigations animate with the View Transitions API (see `main` in app.css).
        // Partial reloads, polls, filters and form posts update in place, so they skip it.
        visitOptions: (_href, options) => ({
            ...options,
            viewTransition: options.viewTransition ?? isPageNavigation(options),
        }),
    },
    ...(realtime ? { live: echo() } : {}),
});

type VisitOptions = NonNullable<Parameters<typeof router.visit>[1]>;

function isPageNavigation(options: VisitOptions): boolean {
    return (
        (options.method ?? 'get') === 'get' &&
        !options.async &&
        !options.preserveState &&
        !options.only?.length &&
        !options.except?.length
    );
}

// Pages prefetched before a change would open with the old data. A change that names its cache tags
// clears only those pages; any other one clears everything.
if (typeof document !== 'undefined') {
    router.on('finish', ({ detail: { visit } }) => {
        if (visit.method !== 'get' && visit.invalidateCacheTags.length === 0) router.flushAll();
    });
}

// Without a listener, Inertia throws when the server can't be reached. Returning false handles it here.
if (typeof document !== 'undefined') {
    router.on('networkError', () => {
        toast.error('Can’t reach the server. Check your connection and try again.', { id: 'offline' });
        return false;
    });
}

// A response that isn't an Inertia page (a proxy's 502, a crash page) opens a modal with its HTML.
// That helps while developing; in production a toast is kinder.
if (!import.meta.env.DEV && typeof document !== 'undefined') {
    router.on('httpException', (event) => {
        event.preventDefault();
        toast.error(`Something went wrong (${event.detail.response.status}). Please try again.`, { id: 'http' });
    });
}

// Screen readers don't notice a client-side page change. When a visit lands on a different page,
// move focus to the content so it is read from the top. `navigate` skips partial reloads.
if (typeof document !== 'undefined') {
    let component: string | undefined;
    router.on('navigate', ({ detail: { page, type } }) => {
        const changed = component !== undefined && page.component !== component;
        component = page.component;
        if (type === 'visit' && changed) {
            document.querySelector<HTMLElement>('[data-page-content]')?.focus({ preventScroll: true });
        }
    });
}

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}
