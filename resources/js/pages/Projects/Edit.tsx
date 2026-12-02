import { Form, Link } from '@inertiajs/react';

import { Field } from '@/components/Field';
import { PageHeader, Panel } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';
import type { Project, ProjectColor } from '@/types';

import { ProjectFields } from '@/components/ProjectFields';

export default function Edit({
    project,
    has_secret,
    colors,
}: {
    project: Project;
    has_secret: boolean;
    colors: ProjectColor[];
}) {
    return (
        <>
            <PageHeader
                title={`Edit ${project.name}`}
                actions={
                    <Link href={`/projects/${project.slug}`} className="text-sm text-muted-foreground hover:underline">
                        ← Back to project
                    </Link>
                }
            />
            <Explain id="projects.edit" className="max-w-2xl">
                <Panel>
                    <Form
                        action={`/projects/${project.slug}`}
                        method="put"
                        transform={(data) => ({
                            ...data,
                            webhook_url: data.webhook_url || null,
                            webhook_secret: data.webhook_secret || null,
                        })}
                        className="grid gap-4"
                    >
                        {({ errors, processing, isDirty }) => (
                            <>
                                <ProjectFields colors={colors} errors={errors} project={project} />
                                <div className="grid gap-4 rounded-lg border border-dashed p-4">
                                    <p className="text-sm font-medium">Completion webhook</p>
                                    <p className="-mt-3 text-xs text-muted-foreground">
                                        When a task is completed, a queued job POSTs JSON here, signed with the secret
                                        (HMAC-SHA256).
                                    </p>
                                    <Field label="URL" error={errors.webhook_url}>
                                        <Input
                                            name="webhook_url"
                                            type="url"
                                            placeholder="https://example.com/hooks/shipyard"
                                            defaultValue={project.webhook_url ?? ''}
                                        />
                                    </Field>
                                    <Field
                                        label="Secret"
                                        error={errors.webhook_secret}
                                        hint={
                                            has_secret
                                                ? 'A secret is stored (encrypted). Leave blank to keep it.'
                                                : 'At least 16 characters.'
                                        }
                                    >
                                        <Input
                                            name="webhook_secret"
                                            type="password"
                                            placeholder={has_secret ? '••••••••••••••••' : ''}
                                        />
                                    </Field>
                                </div>
                                <Button type="submit" disabled={processing || !isDirty} className="justify-self-start">
                                    Save changes
                                </Button>
                            </>
                        )}
                    </Form>
                </Panel>
            </Explain>
        </>
    );
}
