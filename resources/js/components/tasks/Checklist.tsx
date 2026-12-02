import { router, usePage } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import type { ChecklistItem } from '@/types';
import { cn } from 'cn';

/** Sends the whole list on every change and shows it before the server answers. */
export function Checklist({ taskId, items, canEdit }: { taskId: number; items: ChecklistItem[]; canEdit: boolean }) {
    const bag = usePage().props.errors?.checklist as unknown as Record<string, string> | undefined;
    const [title, setTitle] = useState('');

    const save = (next: ChecklistItem[], onError?: () => void) =>
        router.put(
            `/tasks/${taskId}/checklist`,
            { items: next.map(({ title, done }) => ({ title, done })) },
            {
                errorBag: 'checklist',
                only: ['checklist'],
                preserveScroll: true,
                async: true,
                optimistic: () => ({ checklist: next }),
                onError,
            },
        );

    const change = (id: number, changes: Partial<ChecklistItem>) =>
        save(items.map((item) => (item.id === id ? { ...item, ...changes } : item)));

    const add = (event: FormEvent) => {
        event.preventDefault();
        const text = title.trim();
        if (!text) return;
        setTitle('');
        save([...items, { id: -Date.now(), title: text, done: false }], () => setTitle(text));
    };

    return (
        <div className="grid gap-3">
            <ul className="grid gap-1.5">
                {items.length === 0 && <li className="text-sm text-muted-foreground">No steps yet.</li>}
                {items.map((item, index) => (
                    <li key={item.id}>
                        <div className="flex items-center gap-2">
                            <Checkbox
                                checked={item.done}
                                disabled={!canEdit}
                                aria-label={`Done: ${item.title}`}
                                onCheckedChange={(checked) => change(item.id, { done: checked === true })}
                            />
                            <Input
                                key={item.title}
                                defaultValue={item.title}
                                readOnly={!canEdit}
                                aria-label={`Step ${index + 1}`}
                                aria-invalid={Boolean(bag?.[`items.${index}.title`])}
                                className={cn(
                                    'h-7 border-transparent bg-transparent px-1 shadow-none dark:bg-transparent',
                                    item.done && 'text-muted-foreground line-through',
                                )}
                                onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
                                onBlur={(event) => {
                                    const text = event.target.value;
                                    if (text !== item.title) change(item.id, { title: text });
                                }}
                            />
                            {canEdit && (
                                <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label={`Remove ${item.title}`}
                                    onClick={() => save(items.filter((row) => row.id !== item.id))}
                                >
                                    <Trash2 />
                                </Button>
                            )}
                        </div>
                        {bag?.[`items.${index}.title`] && (
                            <p className="pl-6 text-xs text-destructive">{bag[`items.${index}.title`]}</p>
                        )}
                    </li>
                ))}
            </ul>
            {bag?.items && <p className="text-xs text-destructive">{bag.items}</p>}
            {canEdit && (
                <form onSubmit={add} className="flex gap-2">
                    <Input
                        value={title}
                        maxLength={120}
                        placeholder="Add a step…"
                        aria-label="New step"
                        className="h-8"
                        onChange={(event) => setTitle(event.target.value)}
                    />
                    <Button type="submit" size="sm" variant="outline" disabled={!title.trim()}>
                        Add
                    </Button>
                </form>
            )}
        </div>
    );
}
