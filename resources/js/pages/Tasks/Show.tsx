import { Deferred, Form, Link, router, useForm, useProp, WhenMounted } from '@inertiajs/react';
import { useEchoPresence } from '@laravel/echo-react';
import { CheckCircle2, Copy, Download, Paperclip, RotateCcw, ThumbsUp, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Avatar } from '@/components/Avatar';
import { LocalTime } from '@/components/LocalTime';
import { ActivityFeed, FeedSkeleton } from '@/components/ActivityFeed';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Field } from '@/components/Field';
import { SubmitButton, UploadProgress } from '@/components/FormParts';
import { cacheTag } from '@/components/PageLink';
import { Panel, Skeleton } from '@/components/PageHeader';
import { StatusBadge } from '@/components/TaskBadges';
import { Checklist } from '@/components/tasks/Checklist';
import { TaskFields } from '@/components/tasks/TaskFields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { useLiveEvent } from '@/hooks/useLiveEvent';
import { type NewTask, taskPayload } from '@/hooks/useTaskActions';
import { Explain } from '@/learn/Explain';
import { colorDot, formatBytes } from '@/lib/format';
import type { ActivityEntry, ChecklistItem, Task, TaskStatus, UserSummary } from '@/types';
import { cn } from 'cn';

interface Comment {
    id: number;
    body: string;
    user: UserSummary;
    when: string;
}

interface Likes {
    comment_id: number;
    count: number;
    mine: boolean;
}

interface Props {
    task: Task;
    can: { update: boolean; delete: boolean; review: boolean };
    members: UserSummary[];
    review_pending: boolean;
    checks_pending?: boolean;
    me: UserSummary;
    /** Missing while an instant visit shows the page before the server answers. */
    checklist?: ChecklistItem[];
    comments?: Comment[];
    comments_total?: number;
    likes?: Likes[];
    activity?: ActivityEntry[];
}

const realtime = Boolean(import.meta.env.VITE_REVERB_APP_KEY);

export default function Show({
    task,
    can,
    members,
    review_pending,
    checks_pending,
    me,
    checklist,
    comments,
    comments_total,
    activity,
}: Props) {
    const project = task.project!;
    const done = task.status === 'done';

    const setStatus = (status: TaskStatus) =>
        router.visit(`/tasks/${task.id}/completion`, {
            method: status === 'done' ? 'post' : 'delete',
            preserveScroll: true,
            preserveState: true,
            only: ['task', 'activity', 'review_pending', 'checks_pending'],
            invalidateCacheTags: cacheTag.work,
            optimistic: (props) => ({ task: { ...(props.task as Task), status } }),
        });

    return (
        <>
            <WhenMounted fallback={null}>
                <LeaveWhenDeleted task={task} me={me} />
            </WhenMounted>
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
                    {task.creator ? `Created by ${task.creator.name}` : <Skeleton className="inline-block h-3 w-28" />}{' '}
                    · updated <LocalTime value={task.updated_at} format="date" />
                </p>
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
                <div className="grid content-start gap-6 xl:col-span-2">
                    <Explain id="tasks.edit">
                        <Panel title="Details">
                            <TaskEditor task={task} members={members} readOnly={!can.update} />
                        </Panel>
                    </Explain>

                    <Explain id="tasks.checklist">
                        <Panel
                            title={
                                checklist?.length
                                    ? `Checklist (${checklist.filter((item) => item.done).length}/${checklist.length})`
                                    : 'Checklist'
                            }
                        >
                            {checklist ? (
                                <Checklist taskId={task.id} items={checklist} canEdit={can.update} />
                            ) : (
                                <FeedSkeleton rows={2} />
                            )}
                        </Panel>
                    </Explain>

                    <Explain id="tasks.comments">
                        <Panel title={comments ? `Comments (${comments_total})` : 'Comments'}>
                            {comments ? (
                                <Comments task={task} comments={comments} total={comments_total ?? 0} me={me} />
                            ) : (
                                <FeedSkeleton rows={2} />
                            )}
                        </Panel>
                    </Explain>

                    <Panel title="Activity">
                        <Deferred data="activity" fallback={<FeedSkeleton rows={3} />}>
                            <ActivityFeed entries={activity ?? []} />
                        </Deferred>
                    </Panel>
                </div>

                <div className="grid content-start gap-6">
                    <Explain id="tasks.complete">
                        <Panel title="Status">
                            <div className="grid gap-3">
                                {can.update && (
                                    <Button
                                        variant={done ? 'outline' : 'default'}
                                        onClick={() => setStatus(done ? 'todo' : 'done')}
                                    >
                                        {done ? <RotateCcw /> : <CheckCircle2 />}
                                        {done ? 'Reopen task' : 'Mark complete'}
                                    </Button>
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
                            <ReviewPanel
                                task={task}
                                pending={review_pending}
                                checks={checks_pending}
                                canReview={can.review}
                            />
                        </Panel>
                    </Explain>

                    <Explain id="tasks.attachments">
                        <Panel title={`Attachments (${task.attachments?.length ?? 0})`}>
                            <Attachments task={task} canUpload={can.update} />
                        </Panel>
                    </Explain>

                    {can.update && (
                        <Explain id="tasks.copy">
                            <Button
                                variant="outline"
                                className="w-full"
                                onClick={() =>
                                    router.post(`/tasks/${task.id}/copies`, {}, { invalidateCacheTags: cacheTag.work })
                                }
                            >
                                <Copy /> Duplicate task
                            </Button>
                        </Explain>
                    )}

                    {can.delete && (
                        <ConfirmDialog
                            title={`Delete “${task.title}”?`}
                            description="Its comments and files are deleted too. This can’t be undone."
                            onConfirm={() => router.delete(`/tasks/${task.id}`)}
                        >
                            <Button variant="outline" className="text-destructive hover:text-destructive">
                                <Trash2 /> Delete task
                            </Button>
                        </ConfirmDialog>
                    )}
                </div>
            </div>
        </>
    );
}

Show.layout = ({ task }: Props) => ({ project: task.project?.slug });

/** The task's own channel says when someone deletes it, so nobody keeps editing a missing task. */
function LeaveWhenDeleted({ task, me }: { task: Task; me: UserSummary }) {
    useLiveEvent<{ actor_id: number | null; actor: string | null }>(`tasks.${task.id}`, 'TaskDeleted', (event) => {
        if (event.actor_id === me.id) return;
        toast(`${event.actor ?? 'Someone'} deleted “${task.title}”`);
        router.visit(`/projects/${task.project!.slug}`, { replace: true });
    });

    return null;
}

const formData = (task: Task): NewTask => ({
    title: task.title,
    body: task.body,
    status: task.status,
    priority: task.priority,
    due_on: task.due_on ?? '',
    assignee_id: task.assignee_id ? String(task.assignee_id) : '',
});

function TaskEditor({ task, members, readOnly }: { task: Task; members: UserSummary[]; readOnly: boolean }) {
    const form = useForm(`task-${task.id}`, formData(task));

    // `task` is a live prop: take in a teammate's change unless it would overwrite unsaved edits.
    useEffect(() => {
        if (form.isDirty) return;
        form.setDefaults(formData(task));
        form.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [task.updated_at, task.status]);

    // `before` can cancel a visit. Only visits that leave this page ask: live reloads, comments and
    // the save itself stay on it. The form is also remembered, so Back brings the edits back.
    useEffect(() => {
        if (!form.isDirty) return;

        return router.on('before', ({ detail: { visit } }) => {
            if (visit.prefetch || visit.url.pathname === window.location.pathname) return;
            return window.confirm('You have unsaved changes to this task. Leave anyway?');
        });
    }, [form.isDirty]);

    const save = (event: React.FormEvent) => {
        event.preventDefault();
        form.transform(taskPayload);
        form.patch(`/tasks/${task.id}`, {
            preserveScroll: true,
            only: ['task', 'activity', 'review_pending', 'checks_pending'],
            invalidateCacheTags: cacheTag.work,
            onSuccess: () => form.setDefaults(),
        });
    };

    return (
        <form onSubmit={save} className="grid gap-4">
            <TaskFields
                data={form.data}
                errors={form.errors}
                members={members}
                disabled={readOnly}
                onChange={(changes) => form.setData((current) => ({ ...current, ...changes }))}
            />
            {!readOnly && (
                <div className="flex items-center gap-3">
                    <Button type="submit" disabled={form.processing || !form.isDirty}>
                        Save
                    </Button>
                    {form.isDirty && (
                        <Button type="button" variant="ghost" onClick={() => form.reset()}>
                            Discard changes
                        </Button>
                    )}
                    {form.recentlySuccessful && <span className="text-sm text-emerald-600">Saved ✓</span>}
                    {form.data.status === 'review' && task.status !== 'review' && (
                        <span className="text-xs text-amber-700 dark:text-amber-400">
                            Saving will start the review workflow.
                        </span>
                    )}
                </div>
            )}
        </form>
    );
}

/** Adds and removes other people's comments from the broadcast itself, without asking the server. */
function LiveComments({ taskId, comments }: { taskId: number; comments: Comment[] }) {
    useLiveEvent<{ comment: Comment }>(`tasks.${taskId}`, 'CommentPosted', ({ comment }) => {
        if (comments.some((row) => row.id === comment.id)) return;
        router.appendToProp('comments', comment);
        router.replaceProp('comments_total', (total: unknown) => (total as number) + 1);
    });

    useLiveEvent<{ comment_id: number }>(`tasks.${taskId}`, 'CommentDeleted', ({ comment_id }) => {
        router.replaceProp('comments', (rows: unknown) => (rows as Comment[]).filter((row) => row.id !== comment_id));
        router.replaceProp('comments_total', (total: unknown) => Math.max(0, (total as number) - 1));
    });

    return null;
}

function Comments({ task, comments, total, me }: { task: Task; comments: Comment[]; total: number; me: UserSummary }) {
    const notify = useRef<(() => void) | null>(null);
    const [loading, setLoading] = useState(false);
    const oldest = comments.find((comment) => comment.id > 0);

    // The server sends the rows before `oldest` as a prepended merge prop.
    const loadEarlier = () =>
        router.reload({
            only: ['comments'],
            data: { before: oldest?.id },
            preserveUrl: true,
            // Keeps the messages of a form that failed, such as a rejected upload.
            preserveErrors: true,
            onStart: () => setLoading(true),
            onFinish: () => setLoading(false),
        });

    return (
        <div className="grid gap-4">
            {realtime && (
                <WhenMounted fallback={null}>
                    <LiveComments taskId={task.id} comments={comments} />
                </WhenMounted>
            )}
            {oldest && total > comments.length && (
                <Button variant="outline" size="sm" className="w-fit" disabled={loading} onClick={loadEarlier}>
                    Load earlier ({total - comments.length})
                </Button>
            )}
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
                        {comment.id > 0 && <LikeButton commentId={comment.id} />}
                        {comment.user.id === me.id && comment.id > 0 && (
                            <Button
                                variant="ghost"
                                size="icon-xs"
                                aria-label="Delete comment"
                                onClick={() =>
                                    router.delete(`/comments/${comment.id}`, {
                                        preserveScroll: true,
                                        only: ['comments', 'comments_total'],
                                        reset: ['comments'],
                                        invalidateCacheTags: cacheTag.work,
                                        optimistic: (props) => ({
                                            comments_total: (props.comments_total as number) - 1,
                                            comments: (props.comments as Comment[]).filter(
                                                (row) => row.id !== comment.id,
                                            ),
                                        }),
                                    })
                                }
                            >
                                <Trash2 />
                            </Button>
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

            <CommentForm task={task} me={me} onType={() => notify.current?.()} />
        </div>
    );
}

function LikeButton({ commentId }: { commentId: number }) {
    const { value: likes = [] } = useProp<Likes[]>('likes');
    const { count, mine } = likes.find((row) => row.comment_id === commentId) ?? { count: 0, mine: false };

    const toggle = () =>
        router.visit(`/comments/${commentId}/like`, {
            method: mine ? 'delete' : 'post',
            only: ['likes'],
            preserveScroll: true,
            preserveState: true,
            async: true,
            optimistic: (props) => ({
                likes: [
                    ...((props.likes as Likes[] | undefined) ?? []).filter((row) => row.comment_id !== commentId),
                    { comment_id: commentId, count: count + (mine ? -1 : 1), mine: !mine },
                ],
            }),
        });

    return (
        <Button
            variant="ghost"
            size="xs"
            aria-pressed={mine}
            aria-label={mine ? 'Unlike comment' : 'Like comment'}
            className={cn('w-12 tabular-nums', mine && 'text-violet-700 dark:text-violet-300')}
            onClick={toggle}
        >
            <ThumbsUp /> {count || ''}
        </Button>
    );
}

function CommentForm({ task, me, onType }: { task: Task; me: UserSummary; onType: () => void }) {
    const form = useForm({ body: '' });

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        const body = form.data.body.trim();
        if (!body) return;

        // Put the text back if the comment isn't saved, unless there's a new one started.
        const restore = () => form.setData((current) => ({ body: current.body || body }));
        const draft: Comment = { id: -Date.now(), body, user: me, when: 'just now' };

        form.post(`/tasks/${task.id}/comments`, {
            errorBag: 'comment',
            preserveScroll: true,
            only: ['comments', 'comments_total'],
            invalidateCacheTags: cacheTag.work,
            // Replaces the list with the newest comments, so the draft isn't merged with the real one.
            reset: ['comments'],
            optimistic: (props) => ({
                comments: [...(props.comments as Comment[]), draft],
                comments_total: (props.comments_total as number) + 1,
            }),
            onError: restore,
            onNetworkError: restore,
        });
        form.setData('body', '');
    };

    return (
        <form onSubmit={submit} className="grid gap-2">
            <Textarea
                value={form.data.body}
                maxLength={2000}
                placeholder="Write a comment…"
                aria-label="Comment"
                className="min-h-20"
                onChange={(event) => {
                    form.setData('body', event.target.value);
                    onType();
                }}
                aria-invalid={Boolean(form.errors.body)}
            />
            {form.errors.body && <p className="text-xs text-destructive">{form.errors.body}</p>}
            <Button type="submit" size="sm" disabled={!form.data.body.trim()} className="justify-self-end">
                Comment
            </Button>
        </form>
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

function ReviewPanel({
    task,
    pending,
    checks,
    canReview,
}: {
    task: Task;
    pending: boolean;
    checks?: boolean;
    canReview: boolean;
}) {
    if (checks) {
        return (
            <p className="text-sm text-amber-700">
                ⏳ Waiting for the project’s checks to answer. After an hour the reviewers are asked anyway.
            </p>
        );
    }

    if (!pending) {
        return (
            <p className="text-sm text-muted-foreground">
                {task.status === 'review'
                    ? 'In review, but no workflow run is waiting (it may have been seeded directly). Move it out of Review and back to start one.'
                    : 'Set the status to “In review” to start a durable workflow that waits for the reviewers. Two approvals complete the task.'}
            </p>
        );
    }

    if (!canReview) {
        return (
            <p className="text-sm text-amber-700">
                ⏳ A workflow run is suspended, waiting for the owner and the other editors (times out in 3 days).
            </p>
        );
    }

    return (
        <Form
            action={`/tasks/${task.id}/review`}
            method="post"
            errorBag="review"
            disableWhileProcessing
            options={{
                async: true,
                only: ['task', 'activity', 'review_pending', 'checks_pending'],
                preserveScroll: true,
            }}
            className="grid gap-3"
        >
            {({ errors }) => (
                <>
                    <p className="text-sm">
                        ⏳ The review workflow is suspended, waiting for votes. Yours is one of them.
                    </p>
                    <RadioGroup name="decision" defaultValue="approve" className="flex gap-4">
                        <div className="flex items-center gap-2">
                            <RadioGroupItem value="approve" id="review-approve" />
                            <Label htmlFor="review-approve">Approve</Label>
                        </div>
                        <div className="flex items-center gap-2">
                            <RadioGroupItem value="changes" id="review-changes" />
                            <Label htmlFor="review-changes">Request changes</Label>
                        </div>
                    </RadioGroup>
                    <Field label="Note (required when requesting changes)" error={errors.note}>
                        <Textarea name="note" className="min-h-16" />
                    </Field>
                    {errors.decision && <p className="text-xs text-destructive">{errors.decision}</p>}
                    <SubmitButton>Send your vote</SubmitButton>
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
                            <Button
                                variant="ghost"
                                size="icon-xs"
                                aria-label={`Delete ${attachment.name}`}
                                onClick={() =>
                                    router.delete(`/attachments/${attachment.id}`, {
                                        preserveScroll: true,
                                        only: ['task'],
                                        optimistic: (props) => {
                                            const current = props.task as Task;
                                            return {
                                                task: {
                                                    ...current,
                                                    attachments: current.attachments?.filter(
                                                        (file) => file.id !== attachment.id,
                                                    ),
                                                },
                                            };
                                        },
                                    })
                                }
                            >
                                <Trash2 />
                            </Button>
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
                    // Async, so a long upload keeps going while you open another page.
                    options={{ async: true, only: ['task'], preserveScroll: true }}
                    className="grid gap-2 border-t pt-3"
                >
                    {({ errors }) => (
                        <>
                            <Input type="file" name="file" className="text-xs" />
                            {errors.file && <p className="text-xs text-destructive">{errors.file}</p>}
                            <UploadProgress canCancel />
                            <SubmitButton size="sm" variant="outline">
                                Upload
                            </SubmitButton>
                        </>
                    )}
                </Form>
            )}
        </div>
    );
}
