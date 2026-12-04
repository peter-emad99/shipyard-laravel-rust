import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from 'cn';

import type { Prediction } from './behaviour';
import { Code } from './Code';
import { renderInlineCode } from './CodeDrawer';

export function Predict({ prediction }: { prediction: Prediction }) {
    const [chosen, setChosen] = useState<number | null>(null);
    const answered = chosen !== null;

    return (
        <article className="grid grid-cols-1 content-start gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <h3 className="text-sm font-medium">{renderInlineCode(prediction.question)}</h3>
            <Code code={prediction.code} />
            <div className="grid gap-2">
                {prediction.options.map((option, index) => (
                    <Button
                        key={option}
                        variant="outline"
                        size="sm"
                        disabled={answered}
                        onClick={() => setChosen(index)}
                        className={cn(
                            'h-auto justify-start py-1.5 text-left whitespace-normal disabled:opacity-100',
                            answered &&
                                index === prediction.answer &&
                                'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40',
                            index === chosen &&
                                index !== prediction.answer &&
                                'border-rose-400 bg-rose-50 dark:bg-rose-950/30',
                        )}
                    >
                        {option}
                    </Button>
                ))}
            </div>
            {answered && (
                <p className="text-sm" role="status">
                    <span className="font-medium">{chosen === prediction.answer ? 'Right. ' : 'Not quite. '}</span>
                    {renderInlineCode(prediction.why)}
                </p>
            )}
        </article>
    );
}
