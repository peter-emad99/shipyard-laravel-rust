import { useState } from 'react';

import { formatDate } from '@/lib/format';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from 'cn';

export interface Series {
    label: string;
    /** A CSS variable from app.css, e.g. `--series-1`. */
    color: string;
    values: number[];
}

/** A clean axis maximum whose half is a whole number too, for the middle gridline. */
function niceMax(value: number): number {
    const step = 10 ** Math.floor(Math.log10(Math.max(value, 1)));
    const max = [1, 2, 4, 5, 10].map((n) => n * step).find((n) => n >= value) ?? value;
    return max % 2 === 0 ? max : max + 1;
}

/** Plot frame shared by both charts: gridlines, axis labels, per-day hit targets, and the tooltip. */
function Plot({
    label,
    days,
    max,
    series,
    detail,
    crosshair = false,
    children,
}: {
    label: string;
    days: string[];
    max: number;
    series: Series[];
    detail?: (index: number) => string;
    crosshair?: boolean;
    children: (active: number | null) => React.ReactNode;
}) {
    const [active, setActive] = useState<number | null>(null);
    const center = active === null ? 0 : ((active + 0.5) / days.length) * 100;

    return (
        <figure aria-label={label} className="grid gap-2">
            {series.length > 1 && (
                <figcaption className="flex gap-4 text-xs text-muted-foreground">
                    {series.map((item) => (
                        <span key={item.label} className="flex items-center gap-1.5">
                            <span className="h-0.5 w-4" style={{ background: `var(${item.color})` }} />
                            {item.label}
                        </span>
                    ))}
                </figcaption>
            )}
            <div className="relative h-44 pl-8" onPointerLeave={() => setActive(null)}>
                {[max, max / 2, 0].map((tick) => (
                    <div
                        key={tick}
                        className="absolute right-0 left-8 border-t"
                        style={{ bottom: `${(tick / max) * 100}%` }}
                    >
                        <span className="absolute -top-2 -left-8 w-6 text-right text-[10px] text-muted-foreground tabular-nums">
                            {tick}
                        </span>
                    </div>
                ))}
                <div className="relative h-full">
                    {crosshair && active !== null && (
                        <span
                            className="absolute inset-y-0 w-px bg-muted-foreground/40"
                            style={{ left: `${center}%` }}
                        />
                    )}
                    {children(active)}
                    <div className="absolute inset-0 flex">
                        {days.map((day, index) => (
                            <button
                                key={day}
                                type="button"
                                className="h-full flex-1 outline-none focus-visible:ring-2"
                                aria-label={`${formatDate(day)}: ${series
                                    .map((item) => `${item.values[index]} ${item.label}`)
                                    .join(', ')}`}
                                onPointerEnter={() => setActive(index)}
                                onFocus={() => setActive(index)}
                                onBlur={() => setActive(null)}
                            />
                        ))}
                    </div>
                    {active !== null && (
                        <div
                            className={cn(
                                'pointer-events-none absolute top-0 z-10 grid gap-0.5 rounded-md border bg-popover px-2.5 py-1.5 text-xs whitespace-nowrap shadow-md',
                                center > 50 ? '-translate-x-full' : 'translate-x-0',
                            )}
                            style={{ left: `${center}%` }}
                        >
                            <span className="text-muted-foreground">{formatDate(days[active])}</span>
                            {series.map((item) => (
                                <span key={item.label} className="flex items-center gap-1.5">
                                    <span className="h-0.5 w-3" style={{ background: `var(${item.color})` }} />
                                    <strong className="tabular-nums">{item.values[active]}</strong>
                                    <span className="text-muted-foreground">{item.label}</span>
                                </span>
                            ))}
                            {detail && <span className="text-muted-foreground">{detail(active)}</span>}
                        </div>
                    )}
                </div>
            </div>
            <div className="flex justify-between pl-8 text-[10px] text-muted-foreground">
                <span>{formatDate(days[0])}</span>
                <span>{formatDate(days[days.length - 1])}</span>
            </div>
            <details className="text-xs">
                <summary className="cursor-pointer text-muted-foreground">Show as a table</summary>
                <Table className="mt-2 w-full text-left tabular-nums">
                    <TableHeader className="text-muted-foreground">
                        <TableRow>
                            <TableHead className="font-medium">Day</TableHead>
                            {series.map((item) => (
                                <TableHead key={item.label} className="font-medium">
                                    {item.label}
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {days.map((day, index) => (
                            <TableRow key={day} className="border-t">
                                <TableCell>{formatDate(day)}</TableCell>
                                {series.map((item) => (
                                    <TableCell key={item.label}>{item.values[index]}</TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </details>
        </figure>
    );
}

export function BarChart({
    label,
    days,
    series,
    detail,
}: {
    label: string;
    days: string[];
    series: Series;
    detail?: (index: number) => string;
}) {
    const max = niceMax(Math.max(...series.values));

    return (
        <Plot label={label} days={days} max={max} series={[series]} detail={detail}>
            {(active) => (
                <div className="flex h-full items-end">
                    {series.values.map((value, index) => (
                        <div key={days[index]} className="flex h-full flex-1 items-end justify-center px-px">
                            <span
                                className="w-full max-w-6 rounded-t-[4px]"
                                style={{
                                    height: `${(value / max) * 100}%`,
                                    background: `var(${series.color})`,
                                    opacity: active === null || active === index ? 1 : 0.6,
                                }}
                            />
                        </div>
                    ))}
                </div>
            )}
        </Plot>
    );
}

export function LineChart({ label, days, series }: { label: string; days: string[]; series: Series[] }) {
    const max = niceMax(Math.max(...series.flatMap((item) => item.values)));
    const x = (index: number) => ((index + 0.5) / days.length) * 100;
    const y = (value: number) => 100 - (value / max) * 100;

    return (
        <Plot label={label} days={days} max={max} series={series} crosshair>
            {(active) => (
                <>
                    <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="absolute inset-0 size-full overflow-visible"
                        aria-hidden
                    >
                        {series.map((item) => (
                            <polyline
                                key={item.label}
                                points={item.values.map((value, index) => `${x(index)},${y(value)}`).join(' ')}
                                fill="none"
                                stroke={`var(${item.color})`}
                                strokeWidth={2}
                                strokeLinejoin="round"
                                strokeLinecap="round"
                                vectorEffect="non-scaling-stroke"
                            />
                        ))}
                    </svg>
                    {series.map((item) => {
                        const index = active ?? days.length - 1;
                        return (
                            <span
                                key={item.label}
                                className="absolute size-2 -translate-1/2 rounded-full ring-2 ring-card"
                                style={{
                                    left: `${x(index)}%`,
                                    top: `${y(item.values[index])}%`,
                                    background: `var(${item.color})`,
                                }}
                            />
                        );
                    })}
                </>
            )}
        </Plot>
    );
}
