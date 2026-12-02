import { useForm, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';

import { Field } from '@/components/Field';
import { OptionSelect } from '@/components/OptionSelect';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { emptyTask, taskPayload } from '@/hooks/useTaskActions';
import { colorDot } from '@/lib/format';
import type { RecentProject } from '@/types';

import { TaskFields } from './TaskFields';

/** Adds a task from outside its project. You can leave it unassigned or take it yourself. */
export function NewTaskInProjectDialog({
    projects,
    children,
}: {
    projects: RecentProject[];
    children: React.ReactNode;
}) {
    const me = usePage().props.auth.user;
    const [open, setOpen] = useState(false);
    const [slug, setSlug] = useState(projects[0].slug);
    const form = useForm({ ...emptyTask, assignee_id: me ? String(me.id) : '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const title = form.data.title;
        form.transform(taskPayload);
        form.post(`/projects/${slug}/tasks`, {
            errorBag: 'task',
            only: ['tasks'],
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                form.reset();
                toast.success(`Added “${title}”.`);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>New task</DialogTitle>
                    <DialogDescription>Choose a project and a title. The rest can wait.</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="grid gap-4">
                    <Field label="Project">
                        <OptionSelect
                            options={projects.map((project) => ({
                                value: project.slug,
                                label: project.name,
                                icon: <span className={`size-2 rounded-full ${colorDot[project.color]}`} />,
                            }))}
                            value={slug}
                            onValueChange={setSlug}
                        />
                    </Field>
                    <TaskFields
                        data={form.data}
                        errors={form.errors}
                        members={me ? [me] : []}
                        onChange={(changes) => form.setData((current) => ({ ...current, ...changes }))}
                        disablePast
                        autoFocus
                    />
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={form.processing || !form.data.title.trim()}>
                            {form.processing ? 'Adding…' : 'Add task'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
