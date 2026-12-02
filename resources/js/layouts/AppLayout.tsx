import { Link, usePage } from '@inertiajs/react';
import {
    Bell,
    FolderKanban,
    GraduationCap,
    LayoutDashboard,
    ListTodo,
    LogOut,
    Megaphone,
    Search,
    Settings,
    Shield,
    ToggleRight,
    Users,
} from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';

import { Avatar } from '@/components/Avatar';
import { colorDot } from '@/lib/format';
import { Explain } from '@/learn/Explain';
import { LearningProvider, useLearning } from '@/learn/LearningContext';
import { cn } from 'cn';

export default function AppLayout({ children }: { children: ReactNode }) {
    return (
        <LearningProvider>
            <Shell>{children}</Shell>
        </LearningProvider>
    );
}

function Shell({ children }: { children: ReactNode }) {
    const { props, flash } = usePage();
    const { auth, features, recent_projects, unread } = props;
    const user = auth.user;

    useTheme(auth.preferences?.theme ?? 'system');

    return (
        <div className="min-h-screen bg-zinc-50/60 dark:bg-zinc-950">
            {features.maintenance_banner === true && (
                <Explain id="layout.banner">
                    <div className="flex items-center justify-center gap-2 bg-amber-400 px-4 py-2 text-sm font-medium text-amber-950">
                        <Megaphone className="size-4" /> Scheduled maintenance tonight at 22:00 UTC. Expect a few
                        minutes of downtime.
                    </div>
                </Explain>
            )}

            <div className="mx-auto flex max-w-[1400px] gap-6 px-4 py-4 lg:px-6">
                <aside className="sticky top-4 hidden h-[calc(100vh-2rem)] w-60 shrink-0 flex-col gap-6 lg:flex">
                    <Link href={user ? '/dashboard' : '/'} className="flex items-center gap-2 px-2 pt-1">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-500 text-sm font-bold text-white shadow">
                            ⚓
                        </span>
                        <span className="text-lg font-semibold tracking-tight">{props.name}</span>
                    </Link>

                    <Explain id="layout.nav">
                        <nav className="grid gap-0.5">
                            {user ? (
                                <>
                                    <NavLink href="/dashboard" icon={LayoutDashboard}>
                                        Dashboard
                                    </NavLink>
                                    <NavLink href="/projects" icon={FolderKanban}>
                                        Projects
                                    </NavLink>
                                    <NavLink href="/tasks" icon={ListTodo}>
                                        My tasks
                                    </NavLink>
                                    <NavLink href="/notifications" icon={Bell} badge={<UnreadBadge count={unread} />}>
                                        Inbox
                                    </NavLink>
                                    <NavLink href="/search" icon={Search}>
                                        Search
                                    </NavLink>
                                </>
                            ) : (
                                <>
                                    <NavLink href="/login" icon={LogOut}>
                                        Log in
                                    </NavLink>
                                    <NavLink href="/register" icon={Users}>
                                        Create account
                                    </NavLink>
                                </>
                            )}
                            <NavLink href="/learn" icon={GraduationCap}>
                                Learning hub
                            </NavLink>
                            {auth.is_admin && (
                                <>
                                    <p className="mt-4 px-2 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                                        Admin
                                    </p>
                                    <NavLink href="/admin/features" icon={ToggleRight}>
                                        Feature flags
                                    </NavLink>
                                    <NavLink href="/admin/users" icon={Shield}>
                                        Users
                                    </NavLink>
                                </>
                            )}
                        </nav>
                    </Explain>

                    {recent_projects && recent_projects.length > 0 && (
                        <div className="grid gap-1">
                            <p className="px-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                                Recent
                            </p>
                            {recent_projects.map((project) => (
                                <Link
                                    key={project.slug}
                                    href={`/projects/${project.slug}`}
                                    prefetch
                                    className="flex items-center gap-2 truncate rounded-md px-2 py-1.5 text-sm hover:bg-accent"
                                >
                                    <span className={cn('size-2 shrink-0 rounded-full', colorDot[project.color])} />
                                    <span className="truncate">{project.name}</span>
                                </Link>
                            ))}
                        </div>
                    )}

                    <div className="mt-auto grid gap-2">
                        <LearningToggle />
                        {user && (
                            <Explain id="layout.shared">
                                <div className="flex items-center gap-2 rounded-lg border bg-card p-2">
                                    <Avatar user={user} className="size-8" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">{user.name}</p>
                                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                                    </div>
                                    <Link href="/profile" className="rounded p-1 hover:bg-accent" title="Profile">
                                        <Settings className="size-4" />
                                    </Link>
                                    <Link
                                        href="/logout"
                                        method="post"
                                        as="button"
                                        className="rounded p-1 hover:bg-accent"
                                        title="Log out"
                                    >
                                        <LogOut className="size-4" />
                                    </Link>
                                </div>
                            </Explain>
                        )}
                    </div>
                </aside>

                <div className="min-w-0 flex-1">
                    <MobileNav />
                    <main data-page-content className="grid gap-6 pb-16">
                        {children}
                    </main>
                </div>
            </div>

            <Toaster toast={flash.toast} status={props.status} />
        </div>
    );
}

function NavLink({
    href,
    icon: Icon,
    badge,
    children,
}: {
    href: string;
    icon: typeof Bell;
    badge?: ReactNode;
    children: ReactNode;
}) {
    const { url } = usePage();
    const active = url === href || url.startsWith(`${href}/`) || url.startsWith(`${href}?`);

    return (
        <Link
            href={href}
            prefetch
            className={cn(
                'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm text-zinc-600 transition hover:bg-accent hover:text-foreground dark:text-zinc-400',
                active &&
                    'bg-white font-medium text-foreground shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800',
            )}
        >
            <Icon className="size-4" />
            <span className="flex-1">{children}</span>
            {badge}
        </Link>
    );
}

function UnreadBadge({ count }: { count?: number }) {
    if (!count) return null;

    return (
        <Explain id="layout.unread" inline>
            <span className="rounded-full bg-violet-600 px-1.5 text-[10px] font-semibold text-white tabular-nums">
                {count}
            </span>
        </Explain>
    );
}

function LearningToggle() {
    const { enabled, toggle } = useLearning();

    return (
        <Explain id="layout.learning">
            <button
                type="button"
                onClick={toggle}
                className={cn(
                    'flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition',
                    enabled
                        ? 'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-200'
                        : 'bg-card hover:bg-accent',
                )}
            >
                <GraduationCap className="size-4" />
                <span className="flex-1">
                    <span className="block font-medium">Learning mode</span>
                    <span className="block text-xs opacity-70">
                        {enabled ? 'Showing how each part is built' : 'Off'}
                    </span>
                </span>
                <span
                    className={cn(
                        'relative h-5 w-9 rounded-full transition',
                        enabled ? 'bg-violet-600' : 'bg-zinc-300 dark:bg-zinc-700',
                    )}
                >
                    <span
                        className={cn(
                            'absolute top-0.5 size-4 rounded-full bg-white shadow transition-all',
                            enabled ? 'left-[18px]' : 'left-0.5',
                        )}
                    />
                </span>
            </button>
        </Explain>
    );
}

function MobileNav() {
    const { auth, unread } = usePage().props;
    const { enabled, toggle } = useLearning();
    const links = auth.user
        ? [
              ['/dashboard', 'Dashboard'],
              ['/projects', 'Projects'],
              ['/tasks', 'Tasks'],
              ['/notifications', unread ? `Inbox (${unread})` : 'Inbox'],
              ['/search', 'Search'],
              ['/learn', 'Learn'],
              ['/profile', 'Profile'],
          ]
        : [
              ['/login', 'Log in'],
              ['/learn', 'Learn'],
          ];

    return (
        <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1 lg:hidden">
            <span className="mr-1 font-semibold">⚓</span>
            {links.map(([href, label]) => (
                <Link
                    key={href}
                    href={href}
                    prefetch
                    className="shrink-0 rounded-md border bg-card px-2.5 py-1 text-sm"
                >
                    {label}
                </Link>
            ))}
            <button
                type="button"
                onClick={toggle}
                className={cn(
                    'shrink-0 rounded-md border px-2.5 py-1 text-sm',
                    enabled && 'border-violet-400 bg-violet-50 text-violet-800',
                )}
            >
                🎓 {enabled ? 'On' : 'Off'}
            </button>
        </div>
    );
}

function Toaster({ toast, status }: { toast?: string; status: string | null }) {
    const message = typeof toast === 'string' ? toast : status;
    const [visible, setVisible] = useState<string | null>(null);

    useEffect(() => {
        if (!message) return;
        setVisible(message);
        const timer = setTimeout(() => setVisible(null), 4500);
        return () => clearTimeout(timer);
    }, [message]);

    if (!visible) return null;

    return (
        <div className="fixed right-4 bottom-4 z-40 max-w-sm">
            <Explain id="layout.flash">
                <div
                    role="status"
                    className="flex items-start gap-3 rounded-lg border bg-zinc-900 px-4 py-3 text-sm text-white shadow-lg animate-in fade-in slide-in-from-bottom-2 dark:bg-zinc-100 dark:text-zinc-900"
                >
                    <span className="flex-1">{visible}</span>
                    <button type="button" onClick={() => setVisible(null)} className="opacity-60 hover:opacity-100">
                        ✕
                    </button>
                </div>
            </Explain>
        </div>
    );
}

function useTheme(theme: string) {
    useEffect(() => {
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const apply = () => {
            const dark = theme === 'dark' || (theme === 'system' && media.matches);
            document.documentElement.classList.toggle('dark', dark);
        };
        apply();
        try {
            localStorage.setItem('shipyard.theme', theme);
        } catch {
            // Without storage the inline script in app.html falls back to the system theme.
        }
        media.addEventListener('change', apply);
        return () => media.removeEventListener('change', apply);
    }, [theme]);
}
