import { Form, Link, useForm } from '@inertiajs/react';
import { useEchoPresence } from '@laravel/echo-react';
import { CheckCircle2, Download, Paperclip, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { Avatar } from '@/components/Avatar';
import { LocalTime } from '@/components/LocalTime';
import { Field, Select, Textarea } from '@/components/Field';
import { Panel } from '@/components/PageHeader';
import { StatusBadge } from '@/components/TaskBadges';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';
import { colorDot, formatBytes, priorities, statuses } from '@/lib/format';
import type { Priority, Task, TaskStatus, UserSummary } from '@/types';
import { cn } from 'cn';

interface Comment {
    id: number;
    body: string;
    user: UserSummary;
    when: string;
}

interface Props {
    task: Task;
    can: { update: boolean; delete: boolean; review: boolean };
    members: UserSummary[];
    review_pending: boolean;
    me: UserSummary;
    comments: Comment[];
}

const realtime = Boolean(import.meta.env.VITE_REVERB_APP_KEY);

export default function Show({ task, can, members, review_pending, me, comments }: Props) {
    const project = task.project!;
    const done = task.status === 'done';

    return (
        <>
            <div className="grid gap-2">
                <Link
                    href={`/projects/${project.slug}`}
                    className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:underline"
                >
                    <span className={cn('size-2 rounded-full', colorDot[project.color])} /> {project.name}
                </Link>
                <div className="flex flex-wrap items-center gap-3">
                    <h1
                        className={cn(
                            'text-2xl font-semibold tracking-tight',
                            done && 'text-muted-foreground line-through',
                        )}
                    >
                        {task.title}
                    </h1>
                    <StatusBadge status={task.status} />
                </div>
                <p className="text-xs text-muted-foreground">
                    Created by {task.creator?.name} · updated <LocalTime value={task.updated_at} format="date" />
                </p>
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
                <div className="grid content-start gap-6 xl:col-span-2">
                    <Explain id="tasks.edit">
                        <Panel title="Details">
                            <TaskEditor task={task} members={members} readOnly={!can.update} />
                        </Panel>
                    </Explain>

                    <Explain id="tasks.comments">
                        <Panel title={`Comments (${comments.length})`}>
                            <Comments task={task} comments={comments} me={me} />
                        </Panel>
                    </Explain>
                </div>

                <div className="grid content-start gap-6">
                    <Explain id="tasks.complete">
                        <Panel title="Status">
                            <div className="grid gap-3">
                                {can.update && (
                                    <Link
                                        href={`/tasks/${task.id}/completion`}
                                        method={done ? 'delete' : 'post'}
                                        as="button"
                                        preserveScroll
                                        className={cn(
                                            'inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium',
                                            done
                                                ? 'border hover:bg-accent'
                                                : 'bg-emerald-600 text-white hover:bg-emerald-700',
                                        )}
                                    >
                                        {done ? <RotateCcw className="size-4" /> : <CheckCircle2 className="size-4" />}
                                        {done ? 'Reopen task' : 'Mark complete'}
                                    </Link>
                                )}
                                <p className="text-xs text-muted-foreground">
                                    Completing fires <code>TaskCompleted</code> → a queued webhook to the project's URL
                                    (if set).
                                </p>
                            </div>
                        </Panel>
                    </Explain>

                    <Explain id="tasks.review">
                        <Panel title="Review workflow">
                            <ReviewPanel task={task} pending={review_pending} canReview={can.review} />
                        </Panel>
                    </Explain>

                    <Explain id="tasks.attachments">
                        <Panel title={`Attachments (${task.attachments?.length ?? 0})`}>
                            <Attachments task={task} canUpload={can.update} />
                        </Panel>
                    </Explain>

                    {can.delete && (
                        <Link
                            href={`/tasks/${task.id}`}
                            method="delete"
                            as="button"
                            onBefore={() => confirm('Delete this task?')}
                            className="inline-flex items-center justify-center gap-2 rounded-md border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                            <Trash2 className="size-4" /> Delete task
                        </Link>
                    )}
                </div>
            </div>
        </>
    );
}

function TaskEditor({ task, members, readOnly }: { task: Task; members: UserSummary[]; readOnly: boolean }) {
    const form = useForm(`task-${task.id}`, {
        title: task.title,
        body: task.body,
        status: task.status,
        priority: task.priority,
        due_on: task.due_on ?? '',
        assignee_id: task.assignee_id ? String(task.assignee_id) : '',
    });

    // Re-sync when a live update or another tab changes the task underneath us.
    useEffect(() => {
        if (form.isDirty) return;
        form.setDefaults({
            title: task.title,
            body: task.body,
            status: task.status,
            priority: task.priority,
            due_on: task.due_on ?? '',
            assignee_id: task.assignee_id ? String(task.assignee_id) : '',
        });
        form.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [task.updated_at]);

    const save = (event: React.FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            due_on: data.due_on || null,
            assignee_id: data.assignee_id ? Number(data.assignee_id) : null,
        }));
        form.patch(`/tasks/${task.id}`, { preserveScroll: true });
    };

    return (
        <form onSubmit={save} className="grid gap-4">
            <Field label="Title" error={form.errors.title}>
                <Input
                    value={form.data.title}
                    disabled={readOnly}
                    onChange={(event) => form.setData('title', event.target.value)}
                />
            </Field>
            <Field label="Description" error={form.errors.body}>
                <Textarea
                    value={form.data.body}
                    disabled={readOnly}
                    onChange={(event) => form.setData('body', event.target.value)}
                    className="min-h-32"
                />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Status" error={form.errors.status}>
                    <Select
                        value={form.data.status}
                        disabled={readOnly}
                        onChange={(event) => form.setData('status', event.target.value as TaskStatus)}
                    >
                        {statuses.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </Select>
                </Field>
                <Field label="Priority" error={form.errors.priority}>
                    <Select
                        value={form.data.priority}
                        disabled={readOnly}
                        onChange={(event) => form.setData('priority', event.target.value as Priority)}
                    >
                        {priorities.map((p) => (
                            <option key={p.value} value={p.value}>
                                {p.label}
                            </option>
                        ))}
                    </Select>
                </Field>
                <Field label="Due" error={form.errors.due_on}>
                    <Input
                        type="date"
                        value={form.data.due_on}
                        disabled={readOnly}
                        onChange={(event) => form.setData('due_on', event.target.value)}
                    />
                </Field>
                <Field label="Assignee" error={form.errors.assignee_id}>
                    <Select
                        value={form.data.assignee_id}
                        disabled={readOnly}
                        onChange={(event) => form.setData('assignee_id', event.target.value)}
                    >
                        <option value="">Unassigned</option>
                        {members.map((member) => (
                            <option key={member.id} value={member.id}>
                                {member.name}
                            </option>
                        ))}
                    </Select>
                </Field>
            </div>
            {!readOnly && (
                <div className="flex items-center gap-3">
                    <Button type="submit" disabled={form.processing || !form.isDirty}>
                        Save
                    </Button>
                    {form.isDirty && (
                        <button
                            type="button"
                            onClick={() => form.reset()}
                            className="text-sm text-muted-foreground hover:underline"
                        >
                            Discard changes
                        </button>
                    )}
                    {form.recentlySuccessful && <span className="text-sm text-emerald-600">Saved ✓</span>}
                    {form.data.status === 'review' && task.status !== 'review' && (
                        <span className="text-xs text-amber-700">Saving will start the review workflow.</span>
                    )}
                </div>
            )}
        </form>
    );
}

function Comments({ task, comments, me }: { task: Task; comments: Comment[]; me: UserSummary }) {
    const notify = useRef<(() => void) | null>(null);

    return (
        <div className="grid gap-4">
            <ol className="grid gap-4">
                {comments.length === 0 && (
                    <li className="text-sm text-muted-foreground">No comments yet. Start the conversation.</li>
                )}
                {comments.map((comment) => (
                    <li key={comment.id} className="flex gap-3">
                        <Avatar user={comment.user} />
                        <div className="min-w-0 flex-1 rounded-lg bg-muted/50 px-3 py-2">
                            <p className="text-xs">
                                <span className="font-medium">{comment.user.name}</span>{' '}
                                <span className="text-muted-foreground">{comment.when}</span>
                            </p>
                            <p className="text-sm whitespace-pre-wrap">{comment.body}</p>
                        </div>
                        {comment.user.id === me.id && (
                            <Link
                                href={`/comments/${comment.id}`}
                                method="delete"
                                as="button"
                                preserveScroll
                                className="self-start rounded p-1 text-muted-foreground hover:text-red-600"
                                title="Delete"
                            >
                                <Trash2 className="size-3.5" />
                            </Link>
                        )}
                    </li>
                ))}
            </ol>

            {realtime && (
                <TypingIndicator
                    projectId={task.project_id}
                    taskId={task.id}
                    me={me}
                    onReady={(fn) => (notify.current = fn)}
                />
            )}

            <Form
                action={`/tasks/${task.id}/comments`}
                method="post"
                errorBag="comment"
                resetOnSuccess
                options={{ preserveScroll: true, only: ['comments', 'flash', 'errors'] }}
                className="grid gap-2"
            >
                {({ errors, processing }) => (
                    <>
                        <Textarea
                            name="body"
                            placeholder="Write a comment…"
                            className="min-h-20"
                            onChange={() => notify.current?.()}
                            aria-invalid={Boolean(errors.body)}
                        />
                        {errors.body && <p className="text-xs text-destructive">{errors.body}</p>}
                        <Button type="submit" size="sm" disabled={processing} className="justify-self-end">
                            Comment
                        </Button>
                    </>
                )}
            </Form>
        </div>
    );
}

/** Client events ("whispers") go browser → Reverb → browsers, never touching the Rust app. */
function useTyping(projectId: number, taskId: number, me: UserSummary) {
    const { channel } = useEchoPresence(`projects.${projectId}.viewers`);
    const [typers, setTypers] = useState<Record<number, { name: string; at: number }>>({});
    const lastSent = useRef(0);

    useEffect(() => {
        channel()?.listenForWhisper('typing', (event: { id: number; name: string; task_id: number }) => {
            if (event.task_id !== taskId || event.id === me.id) return;
            setTypers((current) => ({ ...current, [event.id]: { name: event.name, at: Date.now() } }));
        });
    }, [channel, taskId, me.id]);

    useEffect(() => {
        const timer = setInterval(() => {
            setTypers((current) =>
                Object.fromEntries(Object.entries(current).filter(([, t]) => Date.now() - t.at < 3000)),
            );
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const notify = useMemo(
        () => () => {
            if (Date.now() - lastSent.current < 1500) return;
            lastSent.current = Date.now();
            channel()?.whisper('typing', { id: me.id, name: me.name, task_id: taskId });
        },
        [channel, me.id, me.name, taskId],
    );

    return { names: Object.values(typers).map((t) => t.name), notify };
}

function TypingIndicator({
    projectId,
    taskId,
    me,
    onReady,
}: {
    projectId: number;
    taskId: number;
    me: UserSummary;
    onReady: (notify: () => void) => void;
}) {
    const { names, notify } = useTyping(projectId, taskId, me);

    useEffect(() => onReady(notify), [notify, onReady]);

    if (names.length === 0) return null;

    return (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="flex gap-0.5">
                <span className="size-1 animate-bounce rounded-full bg-current" />
                <span className="size-1 animate-bounce rounded-full bg-current [animation-delay:150ms]" />
                <span className="size-1 animate-bounce rounded-full bg-current [animation-delay:300ms]" />
            </span>
            {names.join(', ')} {names.length === 1 ? 'is' : 'are'} typing…
        </p>
    );
}

function ReviewPanel({ task, pending, canReview }: { task: Task; pending: boolean; canReview: boolean }) {
    if (!pending) {
        return (
            <p className="text-sm text-muted-foreground">
                {task.status === 'review'
                    ? 'In review, but no workflow run is waiting (it may have been seeded directly). Move it out of Review and back to start one.'
                    : 'Set the status to “In review” to start a durable workflow that waits for the project owner’s decision.'}
            </p>
        );
    }

    if (!canReview) {
        return (
            <p className="text-sm text-amber-700">
                ⏳ A workflow run is suspended, waiting for the project owner to decide (times out in 3 days).
            </p>
        );
    }

    return (
        <Form
            action={`/tasks/${task.id}/review`}
            method="post"
            errorBag="review"
            options={{ preserveScroll: true }}
            className="grid gap-3"
        >
            {({ errors, processing }) => (
                <>
                    <p className="text-sm">
                        ⏳ The review workflow is suspended, waiting for <strong>your</strong> decision.
                    </p>
                    <div className="flex gap-4 text-sm">
                        <label className="flex items-center gap-1.5">
                            <input type="radio" name="decision" value="approve" defaultChecked /> Approve
                        </label>
                        <label className="flex items-center gap-1.5">
                            <input type="radio" name="decision" value="changes" /> Request changes
                        </label>
                    </div>
                    <Field label="Note (required when requesting changes)" error={errors.note}>
                        <Textarea name="note" className="min-h-16" />
                    </Field>
                    {errors.decision && <p className="text-xs text-destructive">{errors.decision}</p>}
                    <Button type="submit" disabled={processing}>
                        Resume workflow with decision
                    </Button>
                </>
            )}
        </Form>
    );
}

function Attachments({ task, canUpload }: { task: Task; canUpload: boolean }) {
    return (
        <div className="grid gap-3">
            <ul className="grid gap-2">
                {(task.attachments ?? []).length === 0 && (
                    <li className="text-sm text-muted-foreground">No files yet.</li>
                )}
                {(task.attachments ?? []).map((attachment) => (
                    <li key={attachment.id} className="flex items-center gap-2 text-sm">
                        <Paperclip className="size-3.5 text-muted-foreground" />
                        {/* A plain <a>: downloads are file responses, not Inertia pages. */}
                        <a href={`/attachments/${attachment.id}`} className="min-w-0 flex-1 truncate hover:underline">
                            {attachment.name}
                        </a>
                        <span className="text-xs text-muted-foreground">{formatBytes(attachment.size)}</span>
                        <a
                            href={`/attachments/${attachment.id}`}
                            className="rounded p-1 hover:bg-accent"
                            title="Download"
                        >
                            <Download className="size-3.5" />
                        </a>
                        {canUpload && (
                            <Link
                                href={`/attachments/${attachment.id}`}
                                method="delete"
                                as="button"
                                preserveScroll
                                className="rounded p-1 hover:bg-accent hover:text-red-600"
                                title="Delete"
                            >
                                <Trash2 className="size-3.5" />
                            </Link>
                        )}
                    </li>
                ))}
            </ul>
            {canUpload && (
                <Form
                    action={`/tasks/${task.id}/attachments`}
                    method="post"
                    errorBag="attachment"
                    resetOnSuccess
                    options={{ preserveScroll: true }}
                    className="grid gap-2 border-t pt-3"
                >
                    {({ errors, processing, progress }) => (
                        <>
                            <Input type="file" name="file" className="text-xs" />
                            {errors.file && <p className="text-xs text-destructive">{errors.file}</p>}
                            {progress && (
                                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full bg-violet-600 transition-all"
                                        style={{ width: `${progress.percentage ?? 0}%` }}
                                    />
                                </div>
                            )}
                            <Button type="submit" size="sm" variant="outline" disabled={processing}>
                                Upload
                            </Button>
                        </>
                    )}
                </Form>
            )}
        </div>
    );
}
