import { Link, usePage } from '@inertiajs/react';
import { Anchor, GraduationCap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import laravel from '../../images/laravel.svg';
import sky from '../../images/sky.webp';

interface Props {
    laravelVersion: string;
}

const docs = 'https://laravel.com/rust/docs';

export default function Welcome({ laravelVersion }: Props) {
    const { auth } = usePage().props;

    return (
        <>
            <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-white text-[#706f6c]">
                <Terrain />

                <main className="relative z-10 grid max-w-2xl justify-items-center gap-6 px-6 text-center">
                    <span className="flex size-12 items-center justify-center rounded-xl bg-orange-600 text-white">
                        <Anchor className="size-6" />
                    </span>
                    <h1 className="text-5xl font-semibold tracking-tight text-zinc-900">Shipyard</h1>
                    <p className="text-lg text-zinc-600">
                        A real-time team task tracker built as a guided tour of <strong>Laravel for Rust</strong> and{' '}
                        <strong>Inertia v3</strong>. Turn on Learning mode anywhere to see how each part is built.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                        {auth.user ? (
                            <Link
                                href="/dashboard"
                                className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
                            >
                                Open your dashboard
                            </Link>
                        ) : (
                            <Link
                                href="/login"
                                className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
                            >
                                Log in to the demo
                            </Link>
                        )}
                        <Link
                            href="/learn"
                            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white/90 px-5 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50"
                        >
                            <GraduationCap className="size-4 text-zinc-600" />
                            Learning hub
                        </Link>
                        {!auth.user && (
                            <Link
                                href="/register"
                                className="px-2 py-2.5 text-sm font-medium text-zinc-600 underline decoration-zinc-400/50 underline-offset-4 transition-colors hover:text-zinc-900 hover:decoration-zinc-900"
                            >
                                Create an account
                            </Link>
                        )}
                    </div>
                    <p className="text-xs text-zinc-500">
                        Demo login: <code>test@example.com</code> / <code>password</code>
                    </p>
                </main>

                <footer className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-4">
                    <img
                        src={laravel}
                        alt="Laravel"
                        title={`Laravel for Rust v${laravelVersion}`}
                        className="h-6 w-auto opacity-65"
                    />
                    <a
                        href={docs}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-zinc-500 underline decoration-zinc-500/30 underline-offset-4 transition-colors hover:text-zinc-800 hover:decoration-zinc-500"
                    >
                        Documentation
                    </a>
                </footer>
            </div>
        </>
    );
}

/** Draws the WebGPU terrain, keeping the sky image for browsers without WebGPU. */
function Terrain() {
    const canvas = useRef<HTMLCanvasElement>(null);
    const [rendering, setRendering] = useState(false);

    useEffect(() => {
        let stop: (() => void) | undefined;
        let cancelled = false;

        import('../welcome/terrain')
            .then(({ renderTerrain }) => renderTerrain(canvas.current!))
            .then((dispose) => {
                if (cancelled) return dispose();
                stop = dispose;
                setRendering(true);
            })
            .catch(() => undefined);

        return () => {
            cancelled = true;
            stop?.();
        };
    }, []);

    return (
        <>
            {!rendering && (
                <div
                    className="absolute inset-0 bg-cover bg-top bg-no-repeat opacity-20"
                    style={{ backgroundImage: `url(${sky})` }}
                />
            )}
            <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
        </>
    );
}
