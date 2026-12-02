import { WhenMounted } from '@inertiajs/react';

const formats = {
    date: { month: 'short', day: 'numeric' },
    datetime: { dateStyle: 'medium', timeStyle: 'short' },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

/**
 * A timestamp in the viewer's own time zone and locale. The SSR server can't know either, so it
 * renders a fixed UTC value and `<WhenMounted>` swaps in the local one right after hydration.
 * Rendering local time on the server would make React's hydration fail on a text mismatch.
 */
export function LocalTime({ value, format = 'datetime' }: { value: string; format?: keyof typeof formats }) {
    const date = new Date(value);
    const utc = date.toLocaleString('en-US', { ...formats[format], timeZone: 'UTC' });

    return (
        <time dateTime={value}>
            <WhenMounted fallback={format === 'date' ? utc : `${utc} UTC`}>
                {() => date.toLocaleString(undefined, formats[format])}
            </WhenMounted>
        </time>
    );
}
