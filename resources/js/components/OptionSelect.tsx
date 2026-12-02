import { type ReactNode, useState } from 'react';

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from 'cn';

export interface Option {
    value: string;
    label: string;
    icon?: ReactNode;
}

/**
 * A shadcn select over a list of options. The label is passed to `SelectValue` so the server renders
 * it too, and `name` adds a hidden input so it works inside Inertia's `<Form>`.
 */
export function OptionSelect({
    options,
    value,
    defaultValue = '',
    onValueChange,
    name,
    className,
    variant = 'default',
    ...trigger
}: {
    options: Option[];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    name?: string;
    className?: string;
    /** `ghost` hides the border until hover, for table cells. */
    variant?: 'default' | 'ghost';
    id?: string;
    disabled?: boolean;
    'aria-label'?: string;
    'aria-invalid'?: boolean;
}) {
    const [internal, setInternal] = useState(defaultValue);
    const current = value ?? internal;
    const selected = options.find((option) => option.value === current);

    const change = (next: string | null) => {
        const real = next ?? '';
        setInternal(real);
        onValueChange?.(real);
    };

    return (
        <>
            {name && <input type="hidden" name={name} value={current} />}
            <Select value={current} onValueChange={change} disabled={trigger.disabled}>
                <SelectTrigger
                    {...trigger}
                    size={variant === 'ghost' ? 'sm' : 'default'}
                    className={cn(
                        'w-full min-w-0',
                        variant === 'ghost' &&
                            'border-transparent bg-transparent px-2 shadow-none hover:border-input dark:bg-transparent [&>svg:last-child]:opacity-0 hover:[&>svg:last-child]:opacity-50',
                        className,
                    )}
                >
                    <SelectValue>
                        {selected?.icon}
                        <span className="truncate">{selected?.label}</span>
                    </SelectValue>
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        {options.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                                {option.icon}
                                {option.label}
                            </SelectItem>
                        ))}
                    </SelectGroup>
                </SelectContent>
            </Select>
        </>
    );
}
