import { useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { ProjectFields } from '@/components/ProjectFields';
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
import { Explain } from '@/learn/Explain';
import type { Project, ProjectColor } from '@/types';

/**
 * Creates a project without leaving the page. It closes as soon as you submit; if the server refuses
 * the project, it reopens with what you typed.
 */
export function NewProjectDialog({ listed = false }: { listed?: boolean }) {
    const [open, setOpen] = useState(false);
    const form = useForm<{ name: string; description: string; color: ProjectColor }>({
        name: '',
        description: '',
        color: 'indigo',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        setOpen(false);

        const now = new Date().toISOString();
        const draft: Project = {
            ...form.data,
            id: -1,
            owner_id: 0,
            slug: '',
            webhook_url: null,
            archived_at: null,
            created_at: now,
            updated_at: now,
            tasks_count: 0,
            open_tasks_count: 0,
            pending: true,
        };

        form.post('/projects', {
            preserveScroll: true,
            optimistic: listed
                ? (props) => ({
                      projects: [...(props.projects as Project[]), draft].sort((a, b) => a.name.localeCompare(b.name)),
                  })
                : undefined,
            onSuccess: () => form.reset(),
            onError: () => setOpen(true),
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <Explain id="projects.create" inline>
                <DialogTrigger asChild>
                    <Button disabled={form.processing}>
                        <Plus /> New project
                    </Button>
                </DialogTrigger>
            </Explain>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>New project</DialogTitle>
                    <DialogDescription>You’ll be its owner. Invite teammates from the project page.</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="grid gap-4">
                    <ProjectFields
                        data={form.data}
                        errors={form.errors}
                        onChange={(changes) => form.setData((current) => ({ ...current, ...changes }))}
                    />
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={!form.data.name.trim()}>
                            Create project
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
