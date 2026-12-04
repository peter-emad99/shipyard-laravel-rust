import { Head, Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Bell,
    CircleCheck,
    FolderKanban,
    GitCompareArrows,
    Lightbulb,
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
import { type ReactNode, useEffect } from 'react';
import { toast } from 'sonner';

import { PageLink } from '@/components/PageLink';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { Switch } from '@/components/ui/switch';
import { colorDot } from '@/lib/format';
import { Explain } from '@/learn/Explain';
import { lessonUrl, outline } from '@/learn/outline';
import { useFinishedLessons } from '@/learn/useFinishedLessons';
import { LearningProvider, useLearning } from '@/learn/LearningContext';
import { cn } from 'cn';

/** `project` is a layout prop: pages inside a project say which one, and the sidebar marks it. */
export default function AppLayout({ children, project }: { children: ReactNode; project?: string }) {
    return (
        <LearningProvider>
            <Head>
                <meta head-key="theme-color" name="theme-color" content="#7c3aed" />
            </Head>
            <Shell project={project}>{children}</Shell>
        </LearningProvider>
    );
}

function Shell({ children, project: current }: { children: ReactNode; project?: string }) {
    const { props } = usePage();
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
                <aside className="sticky top-4 -mx-2 hidden h-[calc(100vh-2rem)] w-64 shrink-0 flex-col gap-6 overflow-y-auto px-2 pb-2 lg:flex">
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
                                    <NavLink href="/reports" icon={BarChart3}>
                                        Reports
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
                            <NavLink href="/rust" icon={Lightbulb}>
                                Learn Rust
                            </NavLink>
                            <LessonLinks />
                            <NavLink href="/compare" icon={GitCompareArrows}>
                                PHP vs Rust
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
                                <PageLink
                                    key={project.slug}
                                    href={`/projects/${project.slug}`}
                                    aria-current={project.slug === current ? 'true' : undefined}
                                    className={cn(
                                        'flex items-center gap-2 truncate rounded-md px-2 py-1.5 text-sm hover:bg-accent',
                                        project.slug === current && 'bg-accent font-medium',
                                    )}
                                >
                                    <span className={cn('size-2 shrink-0 rounded-full', colorDot[project.color])} />
                                    <span className="truncate">{project.name}</span>
                                </PageLink>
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
                    <main data-page-content className="grid grid-cols-1 gap-6 pb-16">
                        {children}
                    </main>
                </div>
            </div>

            <FlashToasts status={props.status} />
            <Toaster theme={auth.preferences?.theme ?? 'system'} />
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
        <PageLink
            href={href}
            className={cn(
                'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm text-zinc-600 transition hover:bg-accent hover:text-foreground dark:text-zinc-400',
                active &&
                    'bg-white font-medium text-foreground shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800',
            )}
        >
            <Icon className="size-4" />
            <span className="flex-1">{children}</span>
            {badge}
        </PageLink>
    );
}

/** Nested under Learn Rust while you're in it. */
function LessonLinks() {
    const path = usePage().url.split(/[?#]/)[0];
    const { finished } = useFinishedLessons();

    if (path !== '/rust' && !path.startsWith('/rust/')) return null;

    return (
        <ol className="mb-1 ml-4 grid gap-0.5 border-l pl-2">
            {Object.entries(outline).map(([id, title], index) => (
                <li key={id}>
                    <PageLink
                        href={lessonUrl(id)}
                        aria-current={path === lessonUrl(id) ? 'page' : undefined}
                        className={cn(
                            'flex items-center gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground',
                            path === lessonUrl(id) && 'bg-accent font-medium text-foreground',
                        )}
                    >
                        <span className="tabular-nums">{index + 1}</span>
                        <span className="flex-1">{title}</span>
                        {finished.includes(id) && (
                            <CircleCheck className="size-3.5 text-emerald-600" aria-label="Finished" />
                        )}
                    </PageLink>
                </li>
            ))}
            <li>
                <PageLink
                    href="/rust/reference"
                    aria-current={path === '/rust/reference' ? 'page' : undefined}
                    className={cn(
                        'block rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground',
                        path === '/rust/reference' && 'bg-accent font-medium text-foreground',
                    )}
                >
                    Reference
                </PageLink>
            </li>
        </ol>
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
            <label
                className={cn(
                    'flex w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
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
                <Switch checked={enabled} onCheckedChange={toggle} aria-label="Learning mode" />
            </label>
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
              ['/reports', 'Reports'],
              ['/search', 'Search'],
              ['/learn', 'Learn'],
              ['/rust', 'Learn Rust'],
              ['/compare', 'PHP vs Rust'],
              ['/profile', 'Profile'],
          ]
        : [
              ['/login', 'Log in'],
              ['/learn', 'Learn'],
              ['/rust', 'Learn Rust'],
              ['/compare', 'PHP vs Rust'],
          ];

    return (
        <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1 lg:hidden">
            <span className="mr-1 font-semibold">⚓</span>
            {links.map(([href, label]) => (
                <PageLink key={href} href={href} className="shrink-0 rounded-md border bg-card px-2.5 py-1 text-sm">
                    {label}
                </PageLink>
            ))}
            <Button variant={enabled ? 'secondary' : 'outline'} size="sm" onClick={toggle}>
                🎓 {enabled ? 'On' : 'Off'}
            </Button>
        </div>
    );
}

function FlashToasts({ status }: { status: string | null }) {
    const { flash } = usePage();
    const { enabled, open } = useLearning();

    // The message doubles as the ID, so the same flash read twice stays one toast.
    useEffect(() => {
        const message = typeof flash.toast === 'string' ? flash.toast : status;
        if (!message) return;
        toast(message, {
            id: message,
            action: enabled ? { label: 'How?', onClick: () => open('layout.flash') } : undefined,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flash, status]);

    return null;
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
