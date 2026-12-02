import { router, usePage } from '@inertiajs/react';
import { useCallback, useMemo } from 'react';
import { toast } from 'sonner';

import { cacheTag } from '@/components/PageLink';
import { isOverdue } from '@/lib/format';
import type { Priority, ProjectStats, Task, TaskStatus, UserSummary } from '@/types';

export interface NewTask {
    title: string;
    body: string;
    status: TaskStatus;
    priority: Priority;
    due_on: string;
    assignee_id: string;
}

export const emptyTask: NewTask = {
    title: '',
    body: '',
    status: 'todo',
    priority: 'medium',
    due_on: '',
    assignee_id: '',
};

type Errors = Record<string, string>;
type TaskChanges = Partial<Pick<Task, 'title' | 'status' | 'priority' | 'due_on' | 'assignee_id'>>;

/** What `POST /projects/{project}/tasks` expects. */
export const taskPayload = (task: NewTask) => ({
    ...task,
    due_on: task.due_on || null,
    assignee_id: task.assignee_id ? Number(task.assignee_id) : null,
});

/** The order `projects::page` queries tasks in (SQLite sorts nulls first), so an optimistic row lands where the real one will. */
export function sortTasks(tasks: Task[]): Task[] {
    const nullsFirst = (a: string | null, b: string | null) =>
        a === b ? 0 : a === null ? -1 : b === null ? 1 : a < b ? -1 : 1;

    return [...tasks].sort(
        (a, b) => nullsFirst(a.completed_at, b.completed_at) || nullsFirst(a.due_on, b.due_on) || b.id - a.id,
    );
}

function withTasks(props: Record<string, unknown>, change: (tasks: Task[]) => Task[]) {
    const tasks = sortTasks(change(props.tasks as Task[]));
    const stats = props.stats as ProjectStats | undefined;
    const done = tasks.filter((task) => task.completed_at).length;

    return {
        tasks,
        ...(stats && {
            stats: {
                ...stats,
                total: tasks.length,
                done,
                overdue: tasks.filter((task) => isOverdue(task.due_on, task.completed_at)).length,
                progress: tasks.length ? Math.floor((done / tasks.length) * 100) : 0,
            },
        }),
    };
}

const firstError = (errors: object): string => {
    const value = Object.values(errors)[0] as unknown;
    return typeof value === 'string' ? value : value && typeof value === 'object' ? firstError(value) : 'Try again.';
};

/**
 * Every task change on the project page. Each one shows its result before the server answers;
 * Inertia puts the old props back if the request fails.
 */
export function useTaskActions(base: string, members: UserSummary[]) {
    const { auth, activity } = usePage().props;
    const me = auth.user;
    // One response brings everything a change affects. The feed is only asked for once it has been opened.
    const only = useMemo(() => (activity ? ['tasks', 'activity'] : ['tasks']), [activity]);

    const add = useCallback(
        (input: NewTask, projectId: number, onError: (errors: Errors) => void) => {
            const id = Date.now();
            const now = new Date(id).toISOString();
            const assignee = members.find((member) => String(member.id) === input.assignee_id) ?? null;
            const draft: Task = {
                id,
                project_id: projectId,
                creator_id: me?.id ?? 0,
                title: input.title,
                body: input.body,
                status: input.status,
                priority: input.priority,
                due_on: input.due_on || null,
                assignee_id: assignee?.id ?? null,
                assignee,
                completed_at: input.status === 'done' ? now : null,
                created_at: now,
                updated_at: now,
                comments_count: 0,
                pending: true,
            };

            router.post(`${base}/tasks`, taskPayload(input), {
                errorBag: 'task',
                only,
                invalidateCacheTags: cacheTag.work,
                preserveScroll: true,
                preserveUrl: true,
                optimistic: (props) => withTasks(props, (tasks) => [draft, ...tasks]),
                onError: (errors) => onError(errors as Errors),
            });
        },
        [base, members, me?.id, only],
    );

    const update = useCallback(
        (task: Task, changes: TaskChanges) => {
            const completed_at =
                changes.status === undefined
                    ? task.completed_at
                    : changes.status === 'done'
                      ? new Date().toISOString()
                      : null;
            const assignee =
                changes.assignee_id === undefined
                    ? task.assignee
                    : (members.find((member) => member.id === changes.assignee_id) ?? null);

            // Only the changed fields are sent: `EditTask` fields are `Sometimes<T>`.
            router.patch(`/tasks/${task.id}`, changes, {
                only,
                invalidateCacheTags: cacheTag.work,
                preserveScroll: true,
                preserveUrl: true,
                optimistic: (props) =>
                    withTasks(props, (tasks) =>
                        tasks.map((row) => (row.id === task.id ? { ...row, ...changes, completed_at, assignee } : row)),
                    ),
                onError: (errors) => toast.error(firstError(errors)),
            });
        },
        [members, only],
    );

    const remove = useCallback(
        (task: Task) => {
            router.delete(`/tasks/${task.id}`, {
                only,
                invalidateCacheTags: cacheTag.work,
                preserveScroll: true,
                preserveUrl: true,
                optimistic: (props) => withTasks(props, (tasks) => tasks.filter((row) => row.id !== task.id)),
                onError: (errors) => toast.error(firstError(errors)),
            });
        },
        [only],
    );

    return { add, update, remove };
}

export type TaskActions = ReturnType<typeof useTaskActions>;
