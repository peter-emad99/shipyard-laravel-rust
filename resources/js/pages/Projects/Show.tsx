import { Deferred, Form, Link, usePage, WhenVisible } from '@inertiajs/react';
import { Archive, ArchiveRestore, Columns3, Download, MessageSquare, Pencil, Trash2, UserMinus } from 'lucide-react';

import { ActivityFeed, FeedSkeleton } from '@/components/ActivityFeed';
import { Avatar } from '@/components/Avatar';
import { Field, Select, Textarea } from '@/components/Field';
import { Panel, Skeleton } from '@/components/PageHeader';
import { DueDate, PriorityLabel, StatusBadge } from '@/components/TaskBadges';
import { Viewers } from '@/components/Viewers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';
import { colorBar, priorities, statuses } from '@/lib/format';
import type { ActivityEntry, MemberRole, Project, Task, TaskStatus, UserSummary } from '@/types';
import { cn } from 'cn';

interface Props {
    project: Project;
    role: MemberRole | null;
    can: { update: boolean; manage: boolean };
    members: { user: UserSummary; role: MemberRole }[];
    filters: { status: TaskStatus | null };
    tasks: Task[];
    stats?: { total: number; done: number; overdue: number; progress: number; computed_at: string };
    activity?: ActivityEntry[];
}

export default function Show({ project, role, can, members, filters, tasks, stats, activity }: Props) {
    const { features } = usePage().props;
    const base = `/projects/${project.slug}`;
    const archived = project.archived_at !== null;

    return (
        <>
            <header className="overflow-hidden rounded-xl border bg-card shadow-sm">
                <div className={cn('h-2 bg-gradient-to-r', colorBar[project.color])} />
                <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                    <div className="grid gap-1">
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
                            {role && (
                                <Explain id="projects.policy" inline>
                                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs">You are {role}</span>
                                </Explain>
                            )}
                            {archived && (
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                                    Archived
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground">{project.description}</p>
                        <Explain id="projects.presence" className="mt-2 w-fit pt-1">
                            <Viewers projectId={project.id} />
                        </Explain>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {features.kanban_board === true ? (
                            <Link
                                href={`${base}/board`}
                                prefetch
                                className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
                            >
                                <Columns3 className="size-4" /> Board
                            </Link>
                        ) : (
                            <Link
                                href={`${base}/board`}
                                className="inline-flex items-center gap-1.5 rounded-md border border-dashed px-3 py-1.5 text-sm text-muted-foreground"
                                title="Behind the kanban_board flag"
                            >
                                <Columns3 className="size-4" /> Board (flagged)
                            </Link>
                        )}
                        <Explain id="projects.export" inline>
                            <Form action={`${base}/export`} method="post" options={{ preserveScroll: true }}>
                                {({ processing }) => (
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
                                    >
                                        <Download className="size-4" /> Export CSV
                                    </button>
                                )}
                            </Form>
                        </Explain>
                        {can.update && (
                            <Link
                                href={`${base}/edit`}
                                className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
                            >
                                <Pencil className="size-4" /> Edit
                            </Link>
                        )}
                        {can.manage && (
                            <Explain id="projects.archive" inline>
                                <Link
                                    href={`${base}/archive`}
                                    method={archived ? 'delete' : 'post'}
                                    as="button"
                                    className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
                                >
                                    {archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
                                    {archived ? 'Restore' : 'Archive'}
                                </Link>
                            </Explain>
                        )}
                        {can.manage && (
                            <Link
                                href={base}
                                method="delete"
                                as="button"
                                onBefore={() => confirm(`Delete “${project.name}” and all of its tasks?`)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                            >
                                <Trash2 className="size-4" />
                            </Link>
                        )}
                    </div>
                </div>
            </header>

            <div className="grid gap-6 xl:grid-cols-3">
                <div className="grid content-start gap-6 xl:col-span-2">
                    <Explain id="projects.tasks">
                        <Panel
                            title={`Tasks (${tasks.length})`}
                            action={
                                <div className="flex gap-1 text-xs">
                                    <FilterLink base={base} status={null} current={filters.status} label="All" />
                                    {statuses.map((status) => (
                                        <FilterLink
                                            key={status.value}
                                            base={base}
                                            status={status.value}
                                            current={filters.status}
                                            label={status.label}
                                        />
                                    ))}
                                </div>
                            }
                        >
                            {tasks.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">No tasks here yet.</p>
                            ) : (
                                <ul className="-my-2 divide-y">
                                    {tasks.map((task) => (
                                        <TaskRow key={task.id} task={task} canComplete={can.update} />
                                    ))}
                                </ul>
                            )}
                        </Panel>
                    </Explain>

                    {can.update && !archived && (
                        <Explain id="projects.new-task">
                            <Panel title="Add a task">
                                <NewTaskForm base={base} members={members.map((m) => m.user)} />
                            </Panel>
                        </Explain>
                    )}
                </div>

                <div className="grid content-start gap-6">
                    <Explain id="projects.stats">
                        <Panel title="Progress">
                            <Deferred data="stats" fallback={<StatsSkeleton />}>
                                {stats && (
                                    <div className="grid gap-3">
                                        <div className="flex items-end justify-between">
                                            <span className="text-3xl font-semibold tabular-nums">
                                                {stats.progress}%
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                computed {stats.computed_at}
                                            </span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                                            <div
                                                className={cn(
                                                    'h-full bg-gradient-to-r transition-all',
                                                    colorBar[project.color],
                                                )}
                                                style={{ width: `${stats.progress}%` }}
                                            />
                                        </div>
                                        <dl className="grid grid-cols-3 text-center text-xs">
                                            <div>
                                                <dd className="text-lg font-semibold">{stats.total}</dd>
                                                <dt className="text-muted-foreground">Total</dt>
                                            </div>
                                            <div>
                                                <dd className="text-lg font-semibold">{stats.done}</dd>
                                                <dt className="text-muted-foreground">Done</dt>
                                            </div>
                                            <div>
                                                <dd
                                                    className={cn(
                                                        'text-lg font-semibold',
                                                        stats.overdue > 0 && 'text-red-600',
                                                    )}
                                                >
                                                    {stats.overdue}
                                                </dd>
                                                <dt className="text-muted-foreground">Overdue</dt>
                                            </div>
                                        </dl>
                                    </div>
                                )}
                            </Deferred>
                        </Panel>
                    </Explain>

                    <Explain id="projects.members">
                        <Panel title={`Members (${members.length})`}>
                            <ul className="grid gap-2">
                                {members.map(({ user, role: memberRole }) => (
                                    <li key={user.id} className="flex items-center gap-2 text-sm">
                                        <Avatar user={user} />
                                        <span className="min-w-0 flex-1 truncate">{user.name}</span>
                                        <span className="text-xs text-muted-foreground capitalize">{memberRole}</span>
                                        {can.manage && memberRole !== 'owner' && (
                                            <Link
                                                href={`${base}/members/${user.id}`}
                                                method="delete"
                                                as="button"
                                                preserveScroll
                                                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-red-600"
                                                title="Remove"
                                            >
                                                <UserMinus className="size-3.5" />
                                            </Link>
                                        )}
                                    </li>
                                ))}
                            </ul>
                            {can.manage && (
                                <Form
                                    action={`${base}/members`}
                                    method="post"
                                    errorBag="invite"
                                    resetOnSuccess
                                    options={{ preserveScroll: true }}
                                    className="mt-4 grid gap-2 border-t pt-4"
                                >
                                    {({ errors, processing }) => (
                                        <>
                                            <div className="flex gap-2">
                                                <Input
                                                    name="email"
                                                    type="email"
                                                    placeholder="teammate@example.com"
                                                    aria-invalid={Boolean(errors.email)}
                                                />
                                                <Select name="role" defaultValue="editor" className="w-28">
                                                    <option value="editor">Editor</option>
                                                    <option value="viewer">Viewer</option>
                                                    <option value="owner">Owner</option>
                                                </Select>
                                            </div>
                                            {(errors.email || errors.role) && (
                                                <p className="text-xs text-destructive">
                                                    {errors.email ?? errors.role}
                                                </p>
                                            )}
                                            <Button type="submit" size="sm" variant="outline" disabled={processing}>
                                                Invite
                                            </Button>
                                        </>
                                    )}
                                </Form>
                            )}
                        </Panel>
                    </Explain>

                    <Explain id="projects.activity">
                        <Panel title="Recent activity">
                            <WhenVisible data="activity" buffer={100} fallback={<FeedSkeleton />}>
                                <ActivityFeed entries={activity ?? []} />
                            </WhenVisible>
                        </Panel>
                    </Explain>
                </div>
            </div>
        </>
    );
}

/** Same box sizes as the loaded stats, so the panels below don't move when they arrive. */
function StatsSkeleton() {
    return (
        <div className="grid gap-3">
            <div className="flex items-end justify-between">
                <Skeleton className="h-9 w-20" />
                <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="h-2 w-full rounded-full" />
            <div className="grid grid-cols-3 justify-items-center gap-x-4">
                {[0, 1, 2].map((i) => (
                    <div key={i} className="grid justify-items-center">
                        <div className="flex h-7 items-center">
                            <Skeleton className="h-5 w-8" />
                        </div>
                        <div className="flex h-4 items-center">
                            <Skeleton className="h-3 w-12" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function FilterLink({
    base,
    status,
    current,
    label,
}: {
    base: string;
    status: TaskStatus | null;
    current: TaskStatus | null;
    label: string;
}) {
    return (
        <Link
            href={status ? `${base}?status=${status}` : base}
            only={['tasks', 'filters']}
            preserveState
            preserveScroll
            className={cn('rounded-md px-2 py-1 hover:bg-accent', current === status && 'bg-muted font-medium')}
        >
            {label}
        </Link>
    );
}

function TaskRow({ task, canComplete }: { task: Task; canComplete: boolean }) {
    const done = task.status === 'done';

    return (
        <li className="flex items-center gap-3 py-2.5">
            {canComplete ? (
                <Link
                    href={`/tasks/${task.id}/completion`}
                    method={done ? 'delete' : 'post'}
                    as="button"
                    preserveScroll
                    title={done ? 'Reopen' : 'Complete'}
                    className={cn(
                        'flex size-5 shrink-0 items-center justify-center rounded-full border-2 text-[10px] transition',
                        done
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-zinc-300 hover:border-emerald-500',
                    )}
                >
                    {done && '✓'}
                </Link>
            ) : (
                <span
                    className={cn('size-5 shrink-0 rounded-full border-2', done && 'border-emerald-500 bg-emerald-500')}
                />
            )}
            <Link href={`/tasks/${task.id}`} prefetch className="min-w-0 flex-1">
                <span
                    className={cn(
                        'block truncate text-sm font-medium hover:underline',
                        done && 'text-muted-foreground line-through',
                    )}
                >
                    {task.title}
                </span>
                <span className="flex items-center gap-3">
                    <PriorityLabel priority={task.priority} />
                    <DueDate due={task.due_on} completed={task.completed_at} />
                    {(task.comments_count ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <MessageSquare className="size-3" /> {task.comments_count}
                        </span>
                    )}
                </span>
            </Link>
            {task.assignee && <Avatar user={task.assignee} />}
            <StatusBadge status={task.status} />
        </li>
    );
}

function NewTaskForm({ base, members }: { base: string; members: UserSummary[] }) {
    return (
        <Form
            action={`${base}/tasks`}
            method="post"
            errorBag="task"
            resetOnSuccess
            options={{ preserveScroll: true }}
            transform={(data) => ({
                ...data,
                due_on: data.due_on || null,
                assignee_id: data.assignee_id ? Number(data.assignee_id) : null,
            })}
            className="grid gap-3"
        >
            {({ errors, processing }) => (
                <>
                    <Field label="Title" error={errors.title}>
                        <Input name="title" placeholder="What needs doing?" />
                    </Field>
                    <Field label="Details" error={errors.body}>
                        <Textarea name="body" className="min-h-16" />
                    </Field>
                    <div className="grid gap-3 sm:grid-cols-3">
                        <Field label="Priority" error={errors.priority}>
                            <Select name="priority" defaultValue="medium">
                                {priorities.map((p) => (
                                    <option key={p.value} value={p.value}>
                                        {p.label}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Due" error={errors.due_on}>
                            <Input type="date" name="due_on" />
                        </Field>
                        <Field label="Assignee" error={errors.assignee_id}>
                            <Select name="assignee_id" defaultValue="">
                                <option value="">Unassigned</option>
                                {members.map((member) => (
                                    <option key={member.id} value={member.id}>
                                        {member.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    </div>
                    <Button type="submit" disabled={processing} className="justify-self-start">
                        Add task
                    </Button>
                </>
            )}
        </Form>
    );
}
