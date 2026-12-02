import { router } from '@inertiajs/react';

import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Explain } from '@/learn/Explain';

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
            <Badge variant="secondary">{scope === 'me' ? 'for me' : 'everyone'}</Badge>
            <Switch
                checked={active}
                aria-label={name}
                onCheckedChange={(next) =>
                    router.put(
                        '/admin/features',
                        { name, scope, active: next },
                        {
                            preserveScroll: true,
                            optimistic: (props) =>
                                scope === 'me'
                                    ? { mine: { ...(props.mine as Props['mine']), [name]: next } }
                                    : { everyone: { maintenance_banner: next } },
                        },
                    )
                }
            />
        </div>
    );
}
