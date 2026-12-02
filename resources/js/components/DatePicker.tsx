import { CalendarIcon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatDate } from '@/lib/format';
import { cn } from 'cn';

const toDate = (value: string) => {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
};

const toValue = (date: Date) =>
    [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');

/** Picks a calendar date as `YYYY-MM-DD`, or `''` for none. */
export function DatePicker({
    value,
    onValueChange,
    disablePast = false,
    variant = 'default',
    className,
    overdue = false,
    ...trigger
}: {
    value: string;
    onValueChange: (value: string) => void;
    disablePast?: boolean;
    variant?: 'default' | 'ghost';
    className?: string;
    overdue?: boolean;
    id?: string;
    disabled?: boolean;
    'aria-label'?: string;
    'aria-invalid'?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const selected = value ? toDate(value) : undefined;

    const choose = (next: string) => {
        setOpen(false);
        if (next !== value) onValueChange(next);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                render={
                    <Button
                        {...trigger}
                        type="button"
                        variant={variant === 'ghost' ? 'ghost' : 'outline'}
                        size={variant === 'ghost' ? 'sm' : 'default'}
                        className={cn(
                            'w-full justify-start font-normal',
                            variant === 'ghost' && 'px-2',
                            !value && 'text-muted-foreground',
                            overdue && 'text-red-600 hover:text-red-600 dark:text-red-400',
                            className,
                        )}
                    />
                }
            >
                <CalendarIcon className="text-muted-foreground" />
                {value ? formatDate(value) : 'No date'}
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="single"
                    selected={selected}
                    defaultMonth={selected}
                    onSelect={(date) => choose(date ? toValue(date) : '')}
                    disabled={disablePast ? { before: new Date() } : undefined}
                    autoFocus
                />
                {value && (
                    <div className="border-t p-2">
                        <Button type="button" variant="ghost" size="sm" className="w-full" onClick={() => choose('')}>
                            Clear date
                        </Button>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    );
}
