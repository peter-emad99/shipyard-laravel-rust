import { Deferred, router, usePrefetch } from '@inertiajs/react';
import { RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';

import { BarChart, LineChart } from '@/components/Charts';
import { PageHeader, Panel, Skeleton } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { PriorityLabel } from '@/components/TaskBadges';
import { Button } from '@/components/ui/button';
import { Explain } from '@/learn/Explain';
import { colorDot, formatDate } from '@/lib/format';
import type { Priority, ProjectColor } from '@/types';
import { cn } from 'cn';

interface Props {
    throughput?: { day: string; completed: number; running_total: number }[];
    workload?: { day: string; due: number }[];
    trend?: { day: string; open: number; done: number }[];
    leaderboard?: { id: number; name: string; completed: number; open: number; position: number }[];
    attention?: {
        id: number;
        title: string;
        priority: Priority;
        due_on: string | null;
        project: string;
        reason: 'overdue' | 'stale';
    }[];
    latest_activity?: {
        name: string;
        slug: string;
        color: ProjectColor;
        description: string | null;
        user: string | null;
        when: string | null;
    }[];
}

export default function Index({
    throughput = [],
    workload = [],
    trend = [],
    leaderboard = [],
    attention = [],
    latest_activity = [],
}: Props) {
    return (
        <>
            <PageHeader
                title="Reports"
                description="How work is moving across your active projects."
                actions={<Refresh />}
            />

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Explain id="reports.throughput">
                    <Panel title="Tasks completed, last 14 days">
                        <Deferred data="throughput" fallback={<ChartSkeleton />}>
                            {throughput.length > 0 && (
                                <BarChart
                                    label="Tasks completed per day"
                                    days={throughput.map((row) => row.day)}
                                    series={{
                                        label: 'completed',
                                        color: '--series-1',
                                        values: throughput.map((row) => row.completed),
                                    }}
                                    detail={(index) => `${throughput[index].running_total} so far`}
                                />
                            )}
                        </Deferred>
                    </Panel>
                </Explain>

                <Explain id="reports.trend">
                    <Panel title="Open and done tasks, last 30 days">
                        <Deferred data="trend" fallback={<ChartSkeleton legend />}>
                            {trend.length === 0 ? (
                                <Empty>No snapshots yet. The first one is taken tonight at 23:55 UTC.</Empty>
                            ) : (
                                <LineChart
                                    label="Open and done tasks per day"
                                    days={trend.map((row) => row.day)}
                                    series={[
                                        { label: 'open', color: '--series-1', values: trend.map((row) => row.open) },
                                        { label: 'done', color: '--series-2', values: trend.map((row) => row.done) },
                                    ]}
                                />
                            )}
                        </Deferred>
                    </Panel>
                </Explain>

                <Explain id="reports.cte" className="xl:col-span-2">
                    <Panel title="Open tasks due, next 14 days">
                        <Deferred data="workload" fallback={<ChartSkeleton />}>
                            {workload.length > 0 && (
                                <BarChart
                                    label="Open tasks due per day"
                                    days={workload.map((row) => row.day)}
                                    series={{
                                        label: 'due',
                                        color: '--series-1',
                                        values: workload.map((row) => row.due),
                                    }}
                                />
                            )}
                        </Deferred>
                    </Panel>
                </Explain>

                <Explain id="reports.leaderboard">
                    <Panel title="Leaderboard, last 30 days">
                        <Deferred data="leaderboard" fallback={<ListSkeleton />}>
                            {leaderboard.length === 0 ? (
                                <Empty>Nobody has completed an assigned task in the last 30 days.</Empty>
                            ) : (
                                <ul className="divide-y">
                                    {leaderboard.map((row) => (
                                        <Row key={row.id}>
                                            <span className="w-6 text-sm text-muted-foreground tabular-nums">
                                                {row.position}
                                            </span>
                                            <span className="min-w-0 flex-1 truncate text-sm font-medium">
                                                {row.name}
                                            </span>
                                            <span className="text-sm tabular-nums">{row.completed} done</span>
                                            <span className="w-16 text-right text-xs text-muted-foreground tabular-nums">
                                                {row.open} open
                                            </span>
                                        </Row>
                                    ))}
                                </ul>
                            )}
                        </Deferred>
                    </Panel>
                </Explain>

                <Explain id="reports.attention">
                    <Panel title="Needs attention">
                        <Deferred data="attention" fallback={<ListSkeleton />}>
                            {attention.length === 0 ? (
                                <Empty>Nothing is overdue or stuck.</Empty>
                            ) : (
                                <ul className="divide-y">
                                    {attention.map((task) => (
                                        <Row key={task.id}>
                                            <PageLink href={`/tasks/${task.id}`} className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-medium hover:underline">
                                                    {task.title}
                                                </span>
                                            </PageLink>
                                            <PriorityLabel priority={task.priority} />
                                            <span className="w-32 truncate text-right text-xs text-muted-foreground">
                                                {task.reason === 'overdue'
                                                    ? `Overdue since ${formatDate(task.due_on)}`
                                                    : 'No change in 7 days'}
                                            </span>
                                        </Row>
                                    ))}
                                </ul>
                            )}
                        </Deferred>
                    </Panel>
                </Explain>

                <Explain id="reports.activity" className="xl:col-span-2">
                    <Panel title="Latest activity by project">
                        <Deferred data="latest_activity" fallback={<ListSkeleton />}>
                            {latest_activity.length === 0 ? (
                                <Empty>You have no active projects.</Empty>
                            ) : (
                                <ul className="divide-y">
                                    {latest_activity.map((row) => (
                                        <Row key={row.slug}>
                                            <span className={cn('size-2 shrink-0 rounded-full', colorDot[row.color])} />
                                            <PageLink
                                                href={`/projects/${row.slug}`}
                                                className="w-40 shrink-0 truncate text-sm font-medium hover:underline"
                                            >
                                                {row.name}
                                            </PageLink>
                                            <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                                                {row.description
                                                    ? `${row.user ? `${row.user} ` : ''}${row.description}`
                                                    : 'No activity yet'}
                                            </span>
                                            <span className="shrink-0 text-xs text-muted-foreground">{row.when}</span>
                                        </Row>
                                    ))}
                                </ul>
                            )}
                        </Deferred>
                    </Panel>
                </Explain>
            </div>
        </>
    );
}

function Row({ children }: { children: ReactNode }) {
    return <li className="flex h-10 items-center gap-3">{children}</li>;
}

function Empty({ children }: { children: ReactNode }) {
    return <p className="text-sm text-muted-foreground">{children}</p>;
}

/** Same boxes as the charts: legend, plot, axis labels, and the table toggle. */
/** A prefetched page can be up to 30 seconds old, so it offers the current numbers. */
function Refresh() {
    const { isPrefetched, flush } = usePrefetch();

    return (
        <Button
            variant="outline"
            onClick={() => {
                flush();
                router.reload();
            }}
        >
            <RefreshCw /> {isPrefetched ? 'Refresh prefetched data' : 'Refresh'}
        </Button>
    );
}

function ChartSkeleton({ legend = false }: { legend?: boolean }) {
    return (
        <div className="grid gap-2">
            {legend && <Skeleton className="h-4 w-28" />}
            <Skeleton className="h-44 w-full" />
            <div className="h-[15px]" />
            <Skeleton className="h-4 w-24" />
        </div>
    );
}

function ListSkeleton() {
    return (
        <div className="divide-y">
            {[0, 1, 2].map((i) => (
                <div key={i} className="flex h-10 items-center">
                    <Skeleton className="h-4 w-full" />
                </div>
            ))}
        </div>
    );
}
