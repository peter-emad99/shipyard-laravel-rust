import { Form } from '@inertiajs/react';

import { PageHeader } from '@/components/PageHeader';
import { Explain } from '@/learn/Explain';
import { cn } from 'cn';

interface Props {
    mine: Record<string, boolean | string>;
    everyone: { maintenance_banner: boolean };
}

const descriptions: Record<string, string> = {
    kanban_board:
        'Kanban board route. Defaults: on for admins, 50% lottery for everyone else (resolved once, then stored).',
    dashboard_insights: 'Insights panel on the dashboard. Defaults: on for verified users.',
    maintenance_banner: 'Global banner shown on every page. A scope-less flag.',
};

export default function Features({ mine, everyone }: Props) {
    return (
        <>
            <PageHeader
                title="Feature flags"
                description="Flip flags for yourself or for everyone. Values are stored in the features table."
            />
            <Explain id="admin.features" className="max-w-3xl">
                <div className="divide-y overflow-hidden rounded-xl border bg-card shadow-sm">
                    {Object.entries(mine).map(([name, value]) => (
                        <FlagRow key={name} name={name} scope="me" active={value === true} />
                    ))}
                    <FlagRow name="maintenance_banner" scope="everyone" active={everyone.maintenance_banner} />
                </div>
            </Explain>
        </>
    );
}

function FlagRow({ name, scope, active }: { name: string; scope: 'me' | 'everyone'; active: boolean }) {
    return (
        <div className="flex items-center gap-4 px-5 py-4">
            <div className="min-w-0 flex-1">
                <p className="font-mono text-sm font-medium">{name}</p>
                <p className="text-xs text-muted-foreground">{descriptions[name]}</p>
            </div>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{scope === 'me' ? 'for me' : 'everyone'}</span>
            <Form
                action="/admin/features"
                method="put"
                transform={() => ({ name, scope, active: !active })}
                options={{ preserveScroll: true }}
            >
                {({ processing }) => (
                    <button
                        type="submit"
                        disabled={processing}
                        aria-pressed={active}
                        className={cn(
                            'relative h-6 w-11 rounded-full transition',
                            active ? 'bg-violet-600' : 'bg-zinc-300 dark:bg-zinc-700',
                        )}
                    >
                        <span
                            className={cn(
                                'absolute top-0.5 size-5 rounded-full bg-white shadow transition-all',
                                active ? 'left-[22px]' : 'left-0.5',
                            )}
                        />
                    </button>
                )}
            </Form>
        </div>
    );
}
