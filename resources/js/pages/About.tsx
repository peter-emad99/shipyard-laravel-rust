import { Link, usePage } from '@inertiajs/react';

import { PageHeader, Panel } from '@/components/PageHeader';
import { Explain } from '@/learn/Explain';

const stack = [
    ['Backend', 'Laravel for Rust 0.1: routing, models, queues, workflows, broadcasting, mail, notifications'],
    ['Frontend', 'Inertia v3 + React 19 + TypeScript + Tailwind v4'],
    ['Real-time', 'Reverb (Pusher protocol) + Echo + Inertia live props'],
    ['Database', 'SQLite locally; migrations written in Rust'],
];

export default function About() {
    const { auth } = usePage().props;

    return (
        <>
            <PageHeader
                title="About Shipyard"
                description="A small but feature-dense project tracker, built as a guided tour of the stack."
            />
            <Explain id="public.about" className="grid max-w-3xl gap-6">
                <Panel>
                    <div className="grid gap-4 text-sm leading-relaxed">
                        <p>
                            Teams create <strong>projects</strong>, invite members with roles, and track{' '}
                            <strong>tasks</strong> through To do → In progress → Review → Done. Review is a durable
                            workflow that waits for the owner. Completing a task fires a signed webhook. Everything
                            updates live across browsers.
                        </p>
                        <dl className="grid gap-2">
                            {stack.map(([label, value]) => (
                                <div key={label} className="grid grid-cols-[7rem_1fr] gap-2">
                                    <dt className="font-medium">{label}</dt>
                                    <dd className="text-muted-foreground">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="text-xs text-muted-foreground">
                            This page has no handler: it's registered with <code>route.inertia("/about", "About")</code>{' '}
                            and cached by <code>CacheHeaders</code>.
                        </p>
                    </div>
                </Panel>
                <Explain id="public.head">
                    <div className="flex flex-wrap gap-2">
                        <Link
                            href={auth.user ? '/dashboard' : '/login'}
                            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
                        >
                            {auth.user ? 'Open the dashboard' : 'Log in to the demo'}
                        </Link>
                        <Link href="/learn" className="rounded-md border bg-card px-4 py-2 text-sm">
                            Open the Learning hub
                        </Link>
                    </div>
                </Explain>
            </Explain>
        </>
    );
}
