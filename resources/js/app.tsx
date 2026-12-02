import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/react';
import { echo } from '@inertiajs/react/echo';
import { configureEcho } from '@laravel/echo-react';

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
    },
    ...(realtime ? { live: echo() } : {}),
});

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}
