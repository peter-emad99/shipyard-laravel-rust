import { Field, Textarea } from '@/components/Field';
import { Input } from '@/components/ui/input';
import { colorDot } from '@/lib/format';
import type { Project, ProjectColor } from '@/types';
import { cn } from 'cn';

/** Fields shared by Create and Edit; `<Form>` collects them by `name`. */
export function ProjectFields({
    colors,
    errors,
    project,
}: {
    colors: ProjectColor[];
    errors: Record<string, string | undefined>;
    project?: Project;
}) {
    return (
        <>
            <Field label="Name" error={errors.name}>
                <Input name="name" defaultValue={project?.name} autoFocus required />
            </Field>
            <Field label="Description" error={errors.description}>
                <Textarea name="description" defaultValue={project?.description ?? ''} />
            </Field>
            <fieldset className="grid gap-1.5 text-sm">
                <legend className="mb-1.5 font-medium">Color</legend>
                <div className="flex gap-2">
                    {colors.map((color) => (
                        <label key={color} className="cursor-pointer">
                            <input
                                type="radio"
                                name="color"
                                value={color}
                                defaultChecked={(project?.color ?? 'indigo') === color}
                                className="peer sr-only"
                            />
                            <span
                                className={cn(
                                    'block size-7 rounded-full ring-offset-2 ring-offset-background peer-checked:ring-2 peer-checked:ring-foreground',
                                    colorDot[color],
                                )}
                            />
                        </label>
                    ))}
                </div>
                {errors.color && <span className="text-xs text-destructive">{errors.color}</span>}
            </fieldset>
        </>
    );
}
