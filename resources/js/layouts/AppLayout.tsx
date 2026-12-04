import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Bell,
    FolderKanban,
    GitCompareArrows,
    Lightbulb,
    GraduationCap,
    Layers,
    LayoutDashboard,
    ListTodo,
    LogOut,
    Megaphone,
    Menu,
    Search,
    Settings,
    Shield,
    ToggleRight,
    Users,
} from 'lucide-react';
import { type ReactNode, useEffect, useEffectEvent, useState } from 'react';
import { toast } from 'sonner';

import { PageLink } from '@/components/PageLink';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Toaster } from '@/components/ui/sonner';
import { Switch } from '@/components/ui/switch';
import { colorDot } from '@/lib/format';
import { Explain } from '@/learn/Explain';
import { lessonUrl, outline } from '@/learn/outline';
import { useProgress } from '@/learn/progress';
import { StatusIcon } from '@/learn/StatusIcon';
import { LearningProvider, useLearning } from '@/learn/LearningContext';
import { cn } from 'cn';

/**
 * Layout props. `project` comes from a page's `layout` callback: pages inside a project say which one, and
 * the sidebar marks it. `wide` is set at run time with `setLayoutProps` (the Kanban board), and resets
 * on the next page.
 */
export default function AppLayout({
    children,
    project,
    wide,
}: {
    children: ReactNode;
    project?: string;
    wide?: boolean;
}) {
    return (
        <LearningProvider>
            <Head>
                <meta head-key="theme-color" name="theme-color" content="#7c3aed" />
            </Head>
            <Shell project={project} wide={wide}>
                {children}
            </Shell>
        </LearningProvider>
    );
}

function Shell({ children, project: current, wide }: { children: ReactNode; project?: string; wide?: boolean }) {
    const { props } = usePage();
    const { auth, features } = props;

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

            <div className={cn('mx-auto flex gap-6 px-4 py-4 lg:px-6', wide ? 'max-w-none' : 'max-w-[1400px]')}>
                <aside className="sticky top-4 -mx-2 hidden h-[calc(100vh-2rem)] w-64 shrink-0 flex-col gap-6 overflow-y-auto px-2 pb-2 lg:flex">
                    <SidebarBrand className="px-2 pt-1" />
                    <SidebarBody project={current} />
                </aside>

                <div className="min-w-0 flex-1">
                    <MobileNav project={current} />
                    <main data-page-content tabIndex={-1} className="grid grid-cols-1 gap-6 pb-16 outline-none">
                        {children}
                    </main>
                </div>
            </div>

            <FlashToasts status={props.status} />
            <Toaster theme={auth.preferences?.theme ?? 'system'} />
        </div>
    );
}

function SidebarBrand({ className }: { className?: string }) {
    const { auth, name } = usePage().props;

    return (
        <Link href={auth.user ? '/dashboard' : '/'} className={cn('flex items-center gap-2', className)}>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-500 text-sm font-bold text-white shadow">
                ⚓
            </span>
            <span className="truncate text-lg font-semibold tracking-tight">{name}</span>
        </Link>
    );
}

function SidebarBody({ project: current }: { project?: string }) {
    const { auth, recent_projects, unread } = usePage().props;
    const user = auth.user;

    return (
        <>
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
                    <NavLink href="/learn" icon={GraduationCap} exact>
                        Learning hub
                    </NavLink>
                    <NavLink href="/learn/inertia" icon={Layers}>
                        Inertia concepts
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
        </>
    );
}

function NavLink({
    href,
    icon: Icon,
    badge,
    exact = false,
    children,
}: {
    href: string;
    icon: typeof Bell;
    badge?: ReactNode;
    /** Don't mark it for pages below `href`, such as `/learn/inertia` under `/learn`. */
    exact?: boolean;
    children: ReactNode;
}) {
    const { url } = usePage();
    const path = url.split(/[?#]/)[0];
    const active = path === href || (!exact && path.startsWith(`${href}/`));

    return (
        <PageLink
            href={href}
            className={cn(
                // Inertia sets `data-loading` on the link while its visit runs.
                'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm text-zinc-600 transition hover:bg-accent hover:text-foreground data-loading:animate-pulse dark:text-zinc-400',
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
    const { status } = useProgress();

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
                        {status(id) !== 'new' && <StatusIcon status={status(id)} className="size-3.5" />}
                    </PageLink>
                </li>
            ))}
            <li>
                <PageLink
                    href="/rust/tours"
                    aria-current={path === '/rust/tours' ? 'page' : undefined}
                    className={cn(
                        'block rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground',
                        path === '/rust/tours' && 'bg-accent font-medium text-foreground',
                    )}
                >
                    Code tours
                </PageLink>
            </li>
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

function MobileNav({ project }: { project?: string }) {
    const { auth, unread } = usePage().props;
    const [open, setOpen] = useState(false);

    useEffect(() => router.on('navigate', () => setOpen(false)), []);

    return (
        <header className="mb-4 flex items-center justify-between gap-2 border-b pb-3 lg:hidden">
            <div className="flex min-w-0 items-center gap-2.5">
                <Sheet open={open} onOpenChange={setOpen}>
                    <SheetTrigger render={<Button variant="outline" size="icon-sm" aria-label="Open navigation" />}>
                        <Menu />
                    </SheetTrigger>
                    <SheetContent side="left" className="w-72 gap-0 p-0 sm:max-w-72">
                        <SheetHeader className="border-b px-4 py-4 pr-12">
                            <SheetTitle>
                                <SidebarBrand />
                            </SheetTitle>
                            <SheetDescription className="sr-only">Main navigation</SheetDescription>
                        </SheetHeader>
                        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
                            <SidebarBody project={project} />
                        </div>
                    </SheetContent>
                </Sheet>
                <SidebarBrand className="min-w-0" />
            </div>

            {auth.user && (
                <PageLink
                    href="/notifications"
                    aria-label={unread ? `Inbox (${unread} unread)` : 'Inbox'}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                    <Bell className="size-4" />
                    <UnreadBadge count={unread} />
                </PageLink>
            )}
        </header>
    );
}

function FlashToasts({ status }: { status: string | null }) {
    const { enabled, open } = useLearning();

    // The message doubles as the ID, so the same message shown twice at once stays one toast.
    const show = useEffectEvent((message: unknown) => {
        if (typeof message !== 'string' || !message) return;
        toast(message, {
            id: message,
            action: enabled ? { label: 'How?', onClick: () => open('layout.flash') } : undefined,
        });
    });

    // Inertia fires `flash` once for every response that carries flash data, so a toast never shows twice
    // when the page re-renders or you come Back. The first page's event fires before this effect
    // subscribes, so that one is read from the page.
    const { flash } = usePage();
    const [first] = useState(flash.toast);
    useEffect(() => show(first), [first]);
    useEffect(() => router.on('flash', (event) => show(event.detail.flash.toast)), []);

    // `status` is a shared prop read from the session (see `HandleInertiaRequests::share`), not flash.
    useEffect(() => show(status), [status]);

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
