import { DatePicker } from '@/components/DatePicker';
import { Field } from '@/components/Field';
import { OptionSelect } from '@/components/OptionSelect';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { NewTask } from '@/hooks/useTaskActions';
import type { Priority, TaskStatus, UserSummary } from '@/types';

import { memberOptions, priorityOptions, statusOptions } from './options';

/** The fields the task dialogs and the task page share. */
export function TaskFields({
    data,
    errors,
    members,
    onChange,
    disabled = false,
    disablePast = false,
    autoFocus = false,
}: {
    data: NewTask;
    errors: Partial<Record<keyof NewTask, string>>;
    members: (UserSummary & { open_tasks?: number })[];
    onChange: (changes: Partial<NewTask>) => void;
    disabled?: boolean;
    disablePast?: boolean;
    autoFocus?: boolean;
}) {
    return (
        <>
            <Field label="Title" error={errors.title}>
                <Input
                    value={data.title}
                    disabled={disabled}
                    autoFocus={autoFocus}
                    required
                    maxLength={160}
                    placeholder="What needs doing?"
                    onChange={(event) => onChange({ title: event.target.value })}
                />
            </Field>
            <Field label="Description" error={errors.body}>
                <Textarea
                    value={data.body}
                    disabled={disabled}
                    maxLength={5000}
                    onChange={(event) => onChange({ body: event.target.value })}
                    className="min-h-24"
                />
            </Field>
            <div className="grid grid-cols-2 gap-3">
                <Field label="Status" error={errors.status}>
                    <OptionSelect
                        options={statusOptions}
                        value={data.status}
                        disabled={disabled}
                        onValueChange={(status) => onChange({ status: status as TaskStatus })}
                    />
                </Field>
                <Field label="Priority" error={errors.priority}>
                    <OptionSelect
                        options={priorityOptions}
                        value={data.priority}
                        disabled={disabled}
                        onValueChange={(priority) => onChange({ priority: priority as Priority })}
                    />
                </Field>
                <Field label="Due" error={errors.due_on}>
                    <DatePicker
                        value={data.due_on}
                        disabled={disabled}
                        disablePast={disablePast}
                        onValueChange={(due_on) => onChange({ due_on })}
                    />
                </Field>
                <Field label="Assignee" error={errors.assignee_id}>
                    <OptionSelect
                        options={memberOptions(members)}
                        value={data.assignee_id}
                        disabled={disabled}
                        onValueChange={(assignee_id) => onChange({ assignee_id })}
                    />
                </Field>
            </div>
        </>
    );
}
