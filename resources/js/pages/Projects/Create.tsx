import { Form } from '@inertiajs/react';

import { PageHeader, Panel } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Explain } from '@/learn/Explain';
import type { ProjectColor } from '@/types';

import { ProjectFields } from '@/components/ProjectFields';

export default function Create({ colors }: { colors: ProjectColor[] }) {
    return (
        <>
            <PageHeader
                title="New project"
                description="You'll be its owner. Invite teammates from the project page."
            />
            <Explain id="projects.create" className="max-w-2xl">
                <Panel>
                    <Form action="/projects" method="post" className="grid gap-4">
                        {({ errors, processing }) => (
                            <>
                                <ProjectFields colors={colors} errors={errors} />
                                <Button type="submit" disabled={processing} className="justify-self-start">
                                    Create project
                                </Button>
                            </>
                        )}
                    </Form>
                </Panel>
            </Explain>
        </>
    );
}
