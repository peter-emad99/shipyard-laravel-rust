import { Deferred, Link, usePage, usePoll } from '@inertiajs/react';
import { Activity, AlertTriangle, CheckCircle2, FolderKanban, ListTodo, Radio, Sparkles } from 'lucide-react';

import { ActivityFeed, FeedSkeleton } from '@/components/ActivityFeed';
import { PageHeader, Panel, Skeleton } from '@/components/PageHeader';
import { DueDate, PriorityLabel, StatusBadge } from '@/components/TaskBadges';
import { Explain } from '@/learn/Explain';
import { colorDot, statusLabel } from '@/lib/format';
import type { ActivityEntry, Task, TaskStatus } from '@/types';
import { cn } from 'cn';

interface Props {
    stats: { projects: number; open: number; overdue: number; done_this_week: number };
    due_soon: Task[];
    activity?: ActivityEntry[];
    insights?: {
        by_status: { status: TaskStatus; count: number }[];
        busiest: { name: string; slug: string; open: number }[];
    };
    pulse: { server_time: string; pending_jobs: number | null; running_jobs: number | null };
    tips: string[];
}

export default function Dashboard({ stats, due_soon, activity, insights, pulse, tips }: Props) {
    const { auth, features } = usePage().props;
    const { polling } = usePoll(5000, { only: ['pulse'] });

    return (
        <>
            <PageHeader
                title={`Good to see you, ${auth.user?.name.split(' ')[0]}`}
                description="Everything assigned to you across your projects."
                actions={
                    <Link
                        href="/projects/create"
                        className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
                    >
                        New project
                    </Link>
                }
            />

            <Explain id="dashboard.stats">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <Stat icon={FolderKanban} label="Active projects" value={stats.projects} />
                    <Stat icon={ListTodo} label="Open tasks" value={stats.open} href="/tasks" />
                    <Stat
                        icon={AlertTriangle}
                        label="Overdue"
                        value={stats.overdue}
                        tone={stats.overdue > 0 ? 'danger' : undefined}
                    />
                    <Stat icon={CheckCircle2} label="Done this week" value={stats.done_this_week} tone="success" />
                </div>
            </Explain>

            <div className="grid gap-6 xl:grid-cols-3">
                <div className="grid content-start gap-6 xl:col-span-2">
                    <Explain id="dashboard.stats">
                        <Panel
                            title="Up next for you"
                            action={
                                <Link href="/tasks" className="text-xs text-muted-foreground hover:underline">
                                    All tasks →
                                </Link>
                            }
                        >
                            {due_soon.length === 0 ? (
                                <p className="text-sm text-muted-foreground">Nothing open. Enjoy the quiet. 🌊</p>
                            ) : (
                                <ul className="divide-y">
                                    {due_soon.map((task) => (
                                        <li key={task.id}>
                                            <Link
                                                href={`/tasks/${task.id}`}
                                                prefetch
                                                className="flex items-center gap-3 py-2.5 hover:bg-accent/50"
                                            >
                                                <span
                                                    className={cn(
                                                        'size-2 shrink-0 rounded-full',
                                                        task.project && colorDot[task.project.color],
                                                    )}
                                                />
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate text-sm font-medium">
                                                        {task.title}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {task.project?.name}
                                                    </span>
                                                </span>
                                                <PriorityLabel priority={task.priority} />
                                                <DueDate due={task.due_on} completed={task.completed_at} />
                                                <StatusBadge status={task.status} />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Panel>
                    </Explain>

                    <Explain id="dashboard.activity">
                        <Panel
                            title={
                                <span className="inline-flex items-center gap-2">
                                    <Activity className="size-4" /> Team activity
                                </span>
                            }
                        >
                            <Deferred data="activity" fallback={<FeedSkeleton />}>
                                <ActivityFeed entries={activity ?? []} />
                            </Deferred>
                        </Panel>
                    </Explain>
                </div>

                <div className="grid content-start gap-6">
                    <Explain id="dashboard.insights">
                        <Panel
                            title={
                                <span className="inline-flex items-center gap-2">
                                    <Sparkles className="size-4" /> Insights
                                </span>
                            }
                        >
                            {features.dashboard_insights === true ? (
                                <Deferred
                                    data="insights"
                                    fallback={<InsightsSkeleton />}
                                    rescue={
                                        <p className="text-sm text-destructive">
                                            Insights failed to load, but the rest of the page is fine.
                                        </p>
                                    }
                                >
                                    {insights && <Insights insights={insights} />}
                                </Deferred>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    The <code>dashboard_insights</code> flag is off for you. It turns on for verified
                                    users, and admins can flip it.
                                </p>
                            )}
                        </Panel>
                    </Explain>

                    <Explain id="dashboard.pulse">
                        <Panel
                            title={
                                <span className="inline-flex items-center gap-2">
                                    <Radio className={cn('size-4', polling && 'text-emerald-500')} /> System pulse
                                </span>
                            }
                            action={<span className="text-[10px] text-muted-foreground">polls every 5s</span>}
                        >
                            <dl className="grid grid-cols-3 gap-2 text-center">
                                <PulseValue label="Server time" value={pulse.server_time} />
                                <PulseValue label="Queued jobs" value={pulse.pending_jobs ?? '—'} />
                                <PulseValue label="Running" value={pulse.running_jobs ?? '—'} />
                            </dl>
                        </Panel>
                    </Explain>

                    <Explain id="dashboard.tips">
                        <Panel title="Tips">
                            <ul className="grid gap-2 text-sm text-muted-foreground">
                                {tips.map((tip) => (
                                    <li key={tip} className="flex gap-2">
                                        <span>💡</span> {tip}
                                    </li>
                                ))}
                            </ul>
                        </Panel>
                    </Explain>
                </div>
            </div>
        </>
    );
}

function Stat({
    icon: Icon,
    label,
    value,
    href,
    tone,
}: {
    icon: typeof Activity;
    label: string;
    value: number;
    href?: string;
    tone?: 'danger' | 'success';
}) {
    const body = (
        <div className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-sm transition hover:shadow">
            <span
                className={cn(
                    'flex size-10 items-center justify-center rounded-lg bg-muted',
                    tone === 'danger' && 'bg-red-100 text-red-600 dark:bg-red-950',
                    tone === 'success' && 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950',
                )}
            >
                <Icon className="size-5" />
            </span>
            <span>
                <span className="block text-2xl font-semibold tabular-nums">{value}</span>
                <span className="text-xs text-muted-foreground">{label}</span>
            </span>
        </div>
    );

    return href ? <Link href={href}>{body}</Link> : body;
}

function PulseValue({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="rounded-lg bg-muted/60 p-2">
            <dd className="font-mono text-sm font-semibold tabular-nums">{value}</dd>
            <dt className="text-[10px] text-muted-foreground">{label}</dt>
        </div>
    );
}

/** Mirrors the Insights layout box for box, so the column doesn't grow when the data lands. */
function InsightsSkeleton() {
    return (
        <div className="grid gap-4">
            <Skeleton className="h-3 w-full rounded-full" />
            <div className="grid grid-cols-2 gap-1">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="flex h-4 items-center">
                        <Skeleton className="h-3 w-3/4" />
                    </div>
                ))}
            </div>
            <div className="grid gap-1">
                <div className="flex h-4 items-center">
                    <Skeleton className="h-3 w-28" />
                </div>
                {[0, 1, 2].map((i) => (
                    <div key={i} className="flex h-5 items-center">
                        <Skeleton className="h-3.5 w-full" />
                    </div>
                ))}
            </div>
        </div>
    );
}

function Insights({ insights }: { insights: NonNullable<Props['insights']> }) {
    const total = insights.by_status.reduce((sum, row) => sum + row.count, 0) || 1;
    const colors: Record<TaskStatus, string> = {
        todo: 'bg-zinc-400',
        in_progress: 'bg-blue-500',
        review: 'bg-amber-500',
        done: 'bg-emerald-500',
    };

    return (
        <div className="grid gap-4">
            <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                {insights.by_status.map((row) => (
                    <span
                        key={row.status}
                        className={colors[row.status]}
                        style={{ width: `${(row.count / total) * 100}%` }}
                        title={`${statusLabel(row.status)}: ${row.count}`}
                    />
                ))}
            </div>
            <ul className="grid grid-cols-2 gap-1 text-xs">
                {insights.by_status.map((row) => (
                    <li key={row.status} className="flex items-center gap-1.5">
                        <span className={cn('size-2 rounded-full', colors[row.status])} /> {statusLabel(row.status)}
                        <span className="ml-auto font-medium tabular-nums">{row.count}</span>
                    </li>
                ))}
            </ul>
            <div className="grid gap-1">
                <p className="text-xs font-medium text-muted-foreground">Busiest projects</p>
                {insights.busiest.map((project) => (
                    <Link
                        key={project.slug}
                        href={`/projects/${project.slug}`}
                        className="flex justify-between text-sm hover:underline"
                    >
                        {project.name} <span className="text-muted-foreground tabular-nums">{project.open} open</span>
                    </Link>
                ))}
            </div>
        </div>
    );
}
