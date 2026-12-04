import {
    Deferred,
    Form,
    Head,
    router,
    setLayoutProps,
    usePage,
    useProp,
    WhenMounted,
    WhenVisible,
} from '@inertiajs/react';
import { Archive, ArchiveRestore, Columns3, List, Pencil, Plus, Search, Trash2, UserMinus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { ActivityFeed, FeedSkeleton } from '@/components/ActivityFeed';
import { Avatar } from '@/components/Avatar';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ExportMenu } from '@/components/ExportMenu';
import { SubmitButton } from '@/components/FormParts';
import { OptionSelect } from '@/components/OptionSelect';
import { Panel, Skeleton } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { NewTaskDialog } from '@/components/tasks/NewTaskDialog';
import { statusOptions } from '@/components/tasks/options';
import { TaskBoard } from '@/components/tasks/TaskBoard';
import { TaskTable } from '@/components/tasks/TaskTable';
import { Viewers } from '@/components/Viewers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLiveEvent } from '@/hooks/useLiveEvent';
import { useTaskActions } from '@/hooks/useTaskActions';
import { Explain } from '@/learn/Explain';
import { colorBar, colorHex } from '@/lib/format';
import type {
    ActivityEntry,
    ChangeEvent,
    MemberRole,
    Project,
    ProjectStats,
    Task,
    TaskStatus,
    UserSummary,
} from '@/types';
import { cn } from 'cn';

interface Props {
    view: 'list' | 'board';
    project: Project;
    role: MemberRole | null;
    can: { update: boolean; manage: boolean };
    members: { user: UserSummary; role: MemberRole }[];
    filters: { status: TaskStatus | null };
    tasks: Task[];
    activity?: ActivityEntry[];
}

export default function Show({ view, project, role, can, members, filters, tasks, activity }: Props) {
    const base = `/projects/${project.slug}`;
    const archived = project.archived_at !== null;

    return (
        <>
            <Head>
                <meta head-key="theme-color" name="theme-color" content={colorHex[project.color]} />
            </Head>
            <WhenMounted fallback={null}>
                <TeammateToasts projectId={project.id} />
            </WhenMounted>
            <header className="overflow-hidden rounded-xl border bg-card shadow-sm">
                <div className={cn('h-2 bg-gradient-to-r', colorBar[project.color])} />
                <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                    <div className="grid gap-1">
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
                            {role && (
                                <Explain id="projects.policy" inline>
                                    <Badge variant="secondary">You are {role}</Badge>
                                </Explain>
                            )}
                            {archived && <Badge variant="outline">Archived</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">{project.description}</p>
                        <Explain id="projects.presence" className="mt-2 w-fit pt-1">
                            <Viewers projectId={project.id} />
                        </Explain>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Explain id="projects.export" inline>
                            <ExportMenu base={base} />
                        </Explain>
                        {can.update && (
                            <Button
                                variant="outline"
                                size="sm"
                                nativeButton={false}
                                render={<PageLink href={`${base}/edit`} />}
                            >
                                <Pencil /> Edit
                            </Button>
                        )}
                        {can.manage && (
                            <Explain id="projects.archive" inline>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        router.visit(`${base}/archive`, { method: archived ? 'delete' : 'post' })
                                    }
                                >
                                    {archived ? <ArchiveRestore /> : <Archive />}
                                    {archived ? 'Restore' : 'Archive'}
                                </Button>
                            </Explain>
                        )}
                        {can.manage && (
                            <ConfirmDialog
                                title={`Delete “${project.name}”?`}
                                description="All of its tasks, comments and files are deleted too. This can’t be undone."
                                onConfirm={() => router.delete(base)}
                            >
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Delete project"
                                    className="text-destructive hover:text-destructive"
                                >
                                    <Trash2 />
                                </Button>
                            </ConfirmDialog>
                        )}
                    </div>
                </div>
            </header>

            <Tasks
                key={project.id}
                view={view}
                project={project}
                members={members}
                tasks={tasks}
                filters={filters}
                canEdit={can.update && !archived}
                canManage={can.manage}
            />

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 xl:grid-cols-3">
                <Explain id="projects.stats">
                    <Panel title="Progress">
                        <Deferred data="stats" fallback={<StatsSkeleton />}>
                            <ProjectProgress color={project.color} />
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
                                        <ConfirmDialog
                                            title={`Remove ${user.name}?`}
                                            description="They lose access to this project right away."
                                            action="Remove"
                                            onConfirm={() =>
                                                router.delete(`${base}/members/${user.id}`, {
                                                    preserveScroll: true,
                                                    only: ['members'],
                                                    optimistic: (props) => ({
                                                        members: (props.members as Props['members']).filter(
                                                            (member) => member.user.id !== user.id,
                                                        ),
                                                    }),
                                                })
                                            }
                                        >
                                            <Button variant="ghost" size="icon-xs" aria-label={`Remove ${user.name}`}>
                                                <UserMinus />
                                            </Button>
                                        </ConfirmDialog>
                                    )}
                                </li>
                            ))}
                        </ul>
                        {can.manage && (
                            <Form
                                action={`${base}/members`}
                                method="post"
                                errorBag="invite"
                                disableWhileProcessing
                                resetOnSuccess
                                options={{ async: true, only: ['members'], preserveScroll: true }}
                                className="mt-4 grid gap-2 border-t pt-4"
                            >
                                {({ errors }) => (
                                    <>
                                        <div className="flex gap-2">
                                            <Input
                                                name="email"
                                                type="email"
                                                placeholder="teammate@example.com"
                                                aria-invalid={Boolean(errors.email)}
                                            />
                                            <div className="w-32 shrink-0">
                                                <OptionSelect
                                                    name="role"
                                                    defaultValue="editor"
                                                    aria-label="Role"
                                                    options={[
                                                        { value: 'editor', label: 'Editor' },
                                                        { value: 'viewer', label: 'Viewer' },
                                                    ]}
                                                />
                                            </div>
                                        </div>
                                        {(errors.email || errors.role) && (
                                            <p className="text-xs text-destructive">{errors.email ?? errors.role}</p>
                                        )}
                                        <SubmitButton size="sm" variant="outline">
                                            Invite
                                        </SubmitButton>
                                    </>
                                )}
                            </Form>
                        )}
                    </Panel>
                </Explain>

                <Explain id="projects.activity">
                    <Panel title="Recent activity">
                        {/* One height while loading, loaded and growing, so the page never moves. Going back
                            restores how far you had scrolled. */}
                        <div scroll-region="" className="h-96 overflow-y-auto [scrollbar-gutter:stable]">
                            <WhenVisible data="activity" buffer={300} fallback={<FeedSkeleton rows={8} />}>
                                <ActivityFeed entries={activity ?? []} />
                            </WhenVisible>
                        </div>
                    </Panel>
                </Explain>
            </div>
        </>
    );
}

Show.layout = ({ project }: Props) => ({ project: project.slug });

/** Says what a teammate just did. The live props refresh the page itself. */
function TeammateToasts({ projectId }: { projectId: number }) {
    const me = usePage().props.auth.user;

    const announce = (event: ChangeEvent) => {
        if (event.summary && event.actor_id !== me?.id) toast(`${event.actor ?? 'Someone'} ${event.summary}`);
    };

    useLiveEvent<ChangeEvent>(`projects.${projectId}`, 'TaskChanged', announce);
    useLiveEvent<ChangeEvent>(`projects.${projectId}`, 'ProjectChanged', announce);

    return null;
}

/**
 * The task a teammate just changed, for a few seconds. Inertia fires `live` with the broadcast payload
 * right before it reloads the `tasks` prop. Your own changes are sent `to_others`, so they never land here.
 */
function useTeammateChange() {
    const [taskId, setTaskId] = useState<number | null>(null);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const stop = router.on('live', ({ detail }) => {
            const id = (detail.payload as { task_id?: number } | null)?.task_id;
            if (!detail.event.endsWith('TaskChanged') || !detail.props.includes('tasks') || !id) return;
            setTaskId(id);
            clearTimeout(timer);
            timer = setTimeout(() => setTaskId(null), 2500);
        });

        return () => {
            stop();
            clearTimeout(timer);
        };
    }, []);

    return taskId;
}

function Tasks({
    view,
    project,
    members,
    tasks,
    filters,
    canEdit,
    canManage,
}: {
    view: Props['view'];
    project: Project;
    members: Props['members'];
    tasks: Task[];
    filters: Props['filters'];
    canEdit: boolean;
    canManage: boolean;
}) {
    const { features } = usePage().props;
    const base = `/projects/${project.slug}`;
    const people = useMemo(() => members.map((member) => member.user), [members]);
    const actions = useTaskActions(base, people);
    const status = filters.status;
    const [search, setSearch] = useState('');
    const changed = useTeammateChange();

    // A dynamic layout prop: the board takes the full width. Inertia resets it on the next page.
    useEffect(() => setLayoutProps({ wide: view === 'board' }), [view]);

    const visible = useMemo(() => {
        const needle = search.trim().toLowerCase();
        return tasks.filter(
            (task) =>
                (view === 'board' || !status || task.status === status) &&
                (!needle || task.title.toLowerCase().includes(needle)),
        );
    }, [tasks, status, search, view]);

    // The same page component renders both views, so `optimistic` can switch before the server answers.
    const show = (next: string) =>
        router.visit(next === 'board' ? `${base}/board` : base, {
            only: ['view', 'tasks'],
            preserveState: true,
            preserveScroll: true,
            optimistic: () => ({ view: next }),
        });

    // Every task is already here, so filtering needs no request. `push` adds a history entry, and
    // Back restores the page props that went with it.
    const filter = (next: string) => {
        const value = (next || null) as TaskStatus | null;
        router.push({
            url: value ? `${base}?status=${value}` : base,
            props: (props) => ({ ...props, filters: { status: value } }),
            preserveState: true,
            preserveScroll: true,
        });
    };

    return (
        <section className="grid grid-cols-1 gap-3">
            <div className="flex flex-wrap items-center gap-2">
                <Tabs value={view} onValueChange={show}>
                    <TabsList>
                        <TabsTrigger value="list">
                            <List /> List
                        </TabsTrigger>
                        <TabsTrigger
                            value="board"
                            disabled={features.kanban_board !== true}
                            title={features.kanban_board === true ? undefined : 'Behind the kanban_board feature flag'}
                        >
                            <Columns3 /> Board
                        </TabsTrigger>
                    </TabsList>
                </Tabs>
                <div className="relative min-w-40 flex-1 sm:max-w-64">
                    <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Filter tasks…"
                        aria-label="Filter tasks"
                        className="bg-card pl-9"
                    />
                </div>
                {view === 'list' && (
                    <OptionSelect
                        options={[{ value: '', label: 'Any status' }, ...statusOptions]}
                        value={status ?? ''}
                        onValueChange={filter}
                        aria-label="Status"
                        className="w-40 bg-card"
                    />
                )}
                <span className="text-sm text-muted-foreground tabular-nums">
                    {visible.length === tasks.length ? tasks.length : `${visible.length} of ${tasks.length}`}{' '}
                    {tasks.length === 1 ? 'task' : 'tasks'}
                </span>
                {canEdit && (
                    <div className="ml-auto">
                        <Explain id="projects.new-task" inline>
                            <NewTaskDialog
                                members={people}
                                onAdd={(task, onError) => actions.add(task, project.id, onError)}
                            >
                                <Button>
                                    <Plus /> Add task
                                </Button>
                            </NewTaskDialog>
                        </Explain>
                    </div>
                )}
            </div>

            {view === 'board' ? (
                <Explain id="projects.board">
                    <TaskBoard
                        tasks={visible}
                        project={project}
                        canEdit={canEdit}
                        canManage={canManage}
                        actions={actions}
                    />
                </Explain>
            ) : (
                <Explain id="projects.tasks">
                    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                        <TaskTable
                            tasks={visible}
                            project={project}
                            members={people}
                            canEdit={canEdit}
                            canManage={canManage}
                            filtered={visible.length < tasks.length}
                            newStatus={status ?? 'todo'}
                            highlight={changed}
                            actions={actions}
                        />
                    </div>
                </Explain>
            )}
        </section>
    );
}

/** Reads the prop by name. `loading` is true while a live refresh or a partial reload brings a new value. */
function ProjectProgress({ color }: { color: Project['color'] }) {
    const { value: stats, loading } = useProp<ProjectStats>('stats');
    if (!stats) return null;

    return (
        <div className="grid gap-3" aria-busy={loading}>
            <div className="flex items-end justify-between">
                <span className="text-3xl font-semibold tabular-nums">{stats.progress}%</span>
                <span className="text-xs text-muted-foreground">computed {stats.computed_at}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                    className={cn('h-full bg-gradient-to-r transition-all', colorBar[color])}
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
                    <dd className={cn('text-lg font-semibold', stats.overdue > 0 && 'text-red-600')}>
                        {stats.overdue}
                    </dd>
                    <dt className="text-muted-foreground">Overdue</dt>
                </div>
            </dl>
        </div>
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
