import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from 'cn';

import { Code } from './Code';
import { type Decoded, decoded } from './decode';
import { highlight } from './highlight';
import { language } from './language';

/** Click a piece to read what it means. “Test yourself” hides the notes until you’ve said it aloud. */
export function Decoder({ snippet }: { snippet: Decoded }) {
    const [selected, setSelected] = useState(() => snippet.pieces.findIndex((piece) => piece.note));
    const [testing, setTesting] = useState(false);
    const [revealed, setRevealed] = useState<Set<number>>(() => new Set());
    const [showPhp, setShowPhp] = useState(false);

    const total = snippet.pieces.filter((piece) => piece.note).length;
    const hidden = testing && !revealed.has(selected);

    const toggleTesting = () => {
        setTesting(!testing);
        setRevealed(new Set());
    };

    return (
        <article className="grid grid-cols-1 overflow-hidden rounded-xl border bg-card shadow-sm">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2">
                <h3 className="text-sm font-medium">
                    {snippet.title} <span className="font-mono text-xs text-muted-foreground">{snippet.path}</span>
                </h3>
                <div className="flex flex-wrap gap-1.5">
                    {snippet.php && (
                        <Button size="sm" variant="ghost" aria-pressed={showPhp} onClick={() => setShowPhp(!showPhp)}>
                            {showPhp ? 'Hide PHP' : 'Show it in PHP'}
                        </Button>
                    )}
                    <Button
                        size="sm"
                        variant={testing ? 'default' : 'ghost'}
                        aria-pressed={testing}
                        onClick={toggleTesting}
                    >
                        {testing ? <EyeOff /> : <Eye />}
                        {testing ? `Testing: ${revealed.size} of ${total} revealed` : 'Test yourself'}
                    </Button>
                </div>
            </header>
            <div className={cn('grid grid-cols-1', showPhp && 'xl:grid-cols-2')}>
                <pre className="min-w-0 overflow-x-auto bg-zinc-950 p-4 text-xs leading-6 text-zinc-100">
                    <code>
                        {snippet.pieces.map((piece, index) =>
                            piece.note ? (
                                <button
                                    key={index}
                                    type="button"
                                    aria-pressed={index === selected}
                                    onClick={() => setSelected(index)}
                                    className={cn(
                                        'rounded border-b border-dotted border-violet-400 hover:bg-violet-900',
                                        index === selected && 'bg-violet-700 hover:bg-violet-700',
                                        testing && revealed.has(index) && 'border-solid border-emerald-400',
                                    )}
                                >
                                    {highlight(piece.text, language.code)}
                                </button>
                            ) : (
                                <span key={index}>{highlight(piece.text, language.code)}</span>
                            ),
                        )}
                    </code>
                </pre>
                {showPhp && snippet.php && (
                    <div className="min-w-0 border-t bg-muted/30 p-3 xl:border-t-0 xl:border-l">
                        <p className="mb-2 text-xs text-muted-foreground">The same idea in Laravel PHP</p>
                        <Code code={snippet.php} language="php" />
                    </div>
                )}
            </div>
            <div className="flex min-h-16 flex-wrap items-center gap-2 p-4 text-sm" aria-live="polite">
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                    {snippet.pieces[selected].text}
                </code>
                {hidden ? (
                    <>
                        <span className="text-muted-foreground">What does this mean? Say it, then</span>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setRevealed(new Set(revealed).add(selected))}
                        >
                            Reveal
                        </Button>
                    </>
                ) : (
                    <span>{snippet.pieces[selected].note}</span>
                )}
            </div>
        </article>
    );
}

/** All the decoded snippets, one at a time. */
export function DecoderPicker() {
    const [current, setCurrent] = useState(0);

    return (
        <div className="grid grid-cols-1 gap-3">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a snippet">
                {decoded.map((snippet, position) => (
                    <Button
                        key={snippet.title}
                        size="sm"
                        variant={position === current ? 'default' : 'outline'}
                        aria-pressed={position === current}
                        onClick={() => setCurrent(position)}
                        className="h-auto py-1 whitespace-normal"
                    >
                        {position + 1}. {snippet.title}
                    </Button>
                ))}
            </div>
            <Decoder key={current} snippet={decoded[current]} />
        </div>
    );
}
