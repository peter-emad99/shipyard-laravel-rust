import { type FormEvent, useState } from 'react';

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
import { emptyTask, type NewTask } from '@/hooks/useTaskActions';
import type { UserSummary } from '@/types';

import { TaskFields } from './TaskFields';

/** Closes as soon as you submit; if the server refuses the task, it reopens with what you typed. */
export function NewTaskDialog({
    members,
    onAdd,
    children,
}: {
    members: UserSummary[];
    onAdd: (task: NewTask, onError: (errors: Record<string, string>) => void) => void;
    children: React.ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const [data, setData] = useState<NewTask>(emptyTask);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const submitted = data;
        setOpen(false);
        setErrors({});
        setData(emptyTask);
        onAdd(submitted, (failed) => {
            setData(submitted);
            setErrors(failed);
            setOpen(true);
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>New task</DialogTitle>
                    <DialogDescription>Only the title is required.</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="grid gap-4">
                    <TaskFields
                        data={data}
                        errors={errors}
                        members={members}
                        onChange={(changes) => setData((current) => ({ ...current, ...changes }))}
                        disablePast
                        autoFocus
                    />
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={!data.title.trim()}>
                            Add task
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
