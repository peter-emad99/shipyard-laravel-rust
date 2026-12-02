import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { Field } from '@/components/Field';
import { PageHeader, Panel } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';
import type { Project } from '@/types';

import { ProjectFields } from '@/components/ProjectFields';

export default function Edit({ project, has_secret }: { project: Project; has_secret: boolean }) {
    const form = useForm({
        name: project.name,
        description: project.description ?? '',
        color: project.color,
        webhook_url: project.webhook_url ?? '',
        webhook_secret: '',
        wait_for_checks: project.wait_for_checks ?? false,
    });

    const save = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            webhook_url: data.webhook_url || null,
            webhook_secret: data.webhook_secret || null,
        }));
        form.put(`/projects/${project.slug}`);
    };

    return (
        <>
            <PageHeader
                title={`Edit ${project.name}`}
                actions={
                    <Button variant="ghost" nativeButton={false} render={<Link href={`/projects/${project.slug}`} />}>
                        ← Back to project
                    </Button>
                }
            />
            <Explain id="projects.edit" className="max-w-2xl">
                <Panel>
                    <form onSubmit={save} className="grid gap-4">
                        <ProjectFields
                            data={form.data}
                            errors={form.errors}
                            onChange={(changes) => form.setData((current) => ({ ...current, ...changes }))}
                        />
                        <div className="grid gap-4 rounded-lg border border-dashed p-4">
                            <p className="text-sm font-medium">Completion webhook</p>
                            <p className="-mt-3 text-xs text-muted-foreground">
                                When a task is completed, a queued job POSTs JSON here, signed with the secret
                                (HMAC-SHA256).
                            </p>
                            <Field label="URL" error={form.errors.webhook_url}>
                                <Input
                                    type="url"
                                    placeholder="https://example.com/hooks/shipyard"
                                    value={form.data.webhook_url}
                                    onChange={(event) => form.setData('webhook_url', event.target.value)}
                                />
                            </Field>
                            <Field
                                label="Secret"
                                error={form.errors.webhook_secret}
                                hint={
                                    has_secret
                                        ? 'A secret is stored (encrypted). Leave blank to keep it.'
                                        : 'At least 16 characters.'
                                }
                            >
                                <Input
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder={has_secret ? '••••••••••••••••' : ''}
                                    value={form.data.webhook_secret}
                                    onChange={(event) => form.setData('webhook_secret', event.target.value)}
                                />
                            </Field>
                            <label className="flex items-start gap-2 text-sm">
                                <Checkbox
                                    checked={form.data.wait_for_checks}
                                    onCheckedChange={(checked) => form.setData('wait_for_checks', checked === true)}
                                    className="mt-0.5"
                                />
                                <span>
                                    Wait for checks before a review
                                    <span className="block text-xs text-muted-foreground">
                                        The URL gets a <code>callback_url</code>. POST <code>{'{"passed": true}'}</code>{' '}
                                        to it within an hour; with <code>false</code> the task goes back.
                                    </span>
                                </span>
                            </label>
                        </div>
                        <Button
                            type="submit"
                            disabled={form.processing || !form.isDirty}
                            className="justify-self-start"
                        >
                            Save changes
                        </Button>
                    </form>
                </Panel>
            </Explain>
        </>
    );
}

Edit.layout = ({ project }: { project: Project }) => ({ project: project.slug });
