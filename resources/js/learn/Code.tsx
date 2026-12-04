import { highlight } from './highlight';
import { language } from './language';

export function Code({ code, language: name = language.code }: { code: string; language?: string }) {
    return (
        <pre className="min-w-0 overflow-x-auto rounded-lg bg-zinc-950 p-3 text-xs leading-relaxed text-zinc-100">
            <code>{name === 'text' ? code : highlight(code, name)}</code>
        </pre>
    );
}
