import type { ReactNode } from 'react';

const RUST_KEYWORDS = new Set(
    'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while Some None Ok Err'.split(
        ' ',
    ),
);
const TS_KEYWORDS = new Set(
    'as async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof interface let new null of return switch this throw true try type typeof undefined var void while yield'.split(
        ' ',
    ),
);

const TOKEN =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(#!?\[[^\]\n]*\]?)|(\b[A-Za-z_][A-Za-z0-9_]*!)|(\b\d[\d_.]*\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

// In Rust a single quote starts a character (`'x'`) or a lifetime (`'a`), never a longer string.
const RUST_TOKEN =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\\n]|\\[^'\n]+|\\')')|(#!?\[[^\]\n]*\]?|'[A-Za-z_]\w*)|(\b[A-Za-z_][A-Za-z0-9_]*!)|(\b\d[\d_.]*\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

/** A deliberately tiny highlighter: comments, strings, attributes, macros, keywords, and types. */
export function highlight(code: string, language: string): ReactNode[] {
    const keywords = language === 'rust' ? RUST_KEYWORDS : TS_KEYWORDS;
    const out: ReactNode[] = [];
    let last = 0;
    let key = 0;

    for (const match of code.matchAll(language === 'rust' ? RUST_TOKEN : TOKEN)) {
        const index = match.index ?? 0;
        if (index > last) out.push(code.slice(last, index));
        const [text, comment, string, attribute, macro, number, word] = match;

        let className = '';
        if (comment) className = 'text-zinc-500 italic';
        else if (string) className = 'text-emerald-400';
        else if (attribute && language === 'rust') className = 'text-amber-300';
        else if (macro && language === 'rust') className = 'text-fuchsia-400';
        else if (number) className = 'text-orange-300';
        else if (word && keywords.has(word)) className = 'text-sky-400';
        else if (word && /^[A-Z]/.test(word)) className = 'text-violet-300';

        out.push(
            className ? (
                <span key={key++} className={className}>
                    {text}
                </span>
            ) : (
                text
            ),
        );
        last = index + text.length;
    }

    if (last < code.length) out.push(code.slice(last));
    return out;
}
