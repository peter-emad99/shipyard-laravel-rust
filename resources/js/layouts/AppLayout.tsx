import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Anchor,
    BarChart3,
    Bell,
    FolderKanban,
    GitCompareArrows,
    GraduationCap,
    Layers,
    LayoutDashboard,
    Lightbulb,
    ListTodo,
    LogOut,
    Megaphone,
    Menu,
    PanelLeft,
    Search,
    Settings,
    Shield,
    ToggleRight,
    Users,
} from 'lucide-react';
import { type ReactNode, useEffect, useEffectEvent, useState } from 'react';
import { toast } from 'sonner';

import { Avatar } from '@/components/Avatar';
import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Toaster } from '@/components/ui/sonner';
import { Switch } from '@/components/ui/switch';
import { Explain } from '@/learn/Explain';
import { LearningProvider, useLearning } from '@/learn/LearningContext';
import { lessonUrl, outline } from '@/learn/outline';
import { useProgress } from '@/learn/progress';
import { StatusIcon } from '@/learn/StatusIcon';
import { colorDot } from '@/lib/format';
import { cn } from 'cn';

const SIDEBAR_KEY = 'shipyard.rust.sidebar';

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
                <meta head-key="theme-color" name="theme-color" content="#ea580c" />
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
    const [sidebarOpen, setSidebarOpen] = useState(true);

    useTheme(auth.preferences?.theme ?? 'system');

    useEffect(() => {
        try {
            if (localStorage.getItem(SIDEBAR_KEY) === 'closed') setSidebarOpen(false);
        } catch {
            // Private browsing can block storage.
        }
    }, []);

    const toggleSidebar = () => {
        setSidebarOpen((open) => {
            const next = !open;
            try {
                localStorage.setItem(SIDEBAR_KEY, next ? 'open' : 'closed');
            } catch {
                // Ignore storage errors.
            }
            return next;
        });
    };

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'b') {
                event.preventDefault();
                toggleSidebar();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    return (
        <div className="flex min-h-screen bg-sidebar text-foreground">
            <aside
                className={cn(
                    'sticky top-0 hidden h-screen shrink-0 flex-col gap-5 overflow-y-auto px-3 py-3 transition-[width,padding,opacity] duration-200 lg:flex',
                    sidebarOpen ? 'w-64 opacity-100' : 'w-0 overflow-hidden px-0 opacity-0',
                )}
            >
                <SidebarBrand className="px-2 pt-0.5" />
                <SidebarBody project={current} />
            </aside>

            <div className="flex min-w-0 flex-1 flex-col lg:p-2 lg:pl-0">
                <div className="flex min-h-screen flex-1 flex-col bg-background lg:min-h-0 lg:rounded-xl lg:border lg:shadow-xs">
                    {features.maintenance_banner === true && (
                        <Explain id="layout.banner">
                            <div className="flex items-center justify-center gap-2 bg-amber-400 px-4 py-2 text-xs font-medium text-amber-950 lg:rounded-t-xl">
                                <Megaphone className="size-3.5 shrink-0" /> Scheduled maintenance tonight at 22:00 UTC.
                                Expect a few minutes of downtime.
                            </div>
                        </Explain>
                    )}

                    <TopBar project={current} sidebarOpen={sidebarOpen} onToggleSidebar={toggleSidebar} />

                    <main
                        data-page-content
                        tabIndex={-1}
                        className={cn(
                            'mx-auto grid w-full grid-cols-1 gap-6 px-4 py-5 pb-16 outline-none lg:px-8 lg:py-6',
                            !wide && 'max-w-[1360px]',
                        )}
                    >
                        {children}
                    </main>
                </div>
            </div>

            <FlashToasts status={props.status} />
            <Toaster theme={auth.preferences?.theme ?? 'system'} />
        </div>
    );
}

function TopBar({
    project,
    sidebarOpen,
    onToggleSidebar,
}: {
    project?: string;
    sidebarOpen: boolean;
    onToggleSidebar: () => void;
}) {
    const { auth, unread } = usePage().props;
    const [open, setOpen] = useState(false);

    useEffect(() => router.on('navigate', () => setOpen(false)), []);

    return (
        <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b px-4 lg:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <Sheet open={open} onOpenChange={setOpen}>
                    <SheetTrigger
                        render={
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                className="-ml-1 lg:hidden"
                                aria-label="Open navigation"
                            />
                        }
                    >
                        <Menu className="size-4" />
                    </SheetTrigger>
                    <SheetContent side="left" className="w-72 gap-0 bg-sidebar p-0 sm:max-w-72">
                        <SheetHeader className="border-b px-4 py-3.5 pr-12">
                            <SheetTitle>
                                <SidebarBrand />
                            </SheetTitle>
                            <SheetDescription className="sr-only">Main navigation</SheetDescription>
                        </SheetHeader>
                        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-3">
                            <SidebarBody project={project} />
                        </div>
                    </SheetContent>
                </Sheet>

                <Button
                    variant="ghost"
                    size="icon-sm"
                    className="-ml-1 hidden lg:inline-flex"
                    onClick={onToggleSidebar}
                    aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                    title="Toggle sidebar (⌘B)"
                >
                    <PanelLeft className="size-4" />
                </Button>

                <div className="lg:hidden">
                    <SidebarBrand compact />
                </div>

                <span className="hidden items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-800 lg:inline-flex dark:border-orange-900 dark:bg-orange-950/60 dark:text-orange-300">
                    <span className="size-1.5 rounded-full bg-orange-500" />
                    Laravel for Rust
                </span>
            </div>

            {auth.user && (
                <PageLink
                    href="/notifications"
                    aria-label={unread ? `Inbox (${unread} unread)` : 'Inbox'}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
                >
                    <Bell className="size-4" />
                    <UnreadBadge count={unread} />
                </PageLink>
            )}
        </header>
    );
}

function SidebarBrand({ className, compact = false }: { className?: string; compact?: boolean }) {
    const { auth, name } = usePage().props;

    return (
        <Link href={auth.user ? '/dashboard' : '/'} className={cn('flex items-center gap-2.5', className)}>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-orange-600 text-white shadow-xs dark:bg-orange-500 dark:text-orange-950">
                <Anchor className="size-4" />
            </span>
            <span className="min-w-0 flex-1 text-left">
                <span className="block truncate text-sm leading-tight font-semibold">{name}</span>
                {!compact && (
                    <span className="block truncate text-[11px] leading-tight text-orange-700 dark:text-orange-400">
                        Laravel for Rust · Rust
                    </span>
                )}
            </span>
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
                            <p className="px-2 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                                Workspace
                            </p>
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
                    <p className="mt-4 px-2 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        Learn
                    </p>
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
                                'flex items-center gap-2 truncate rounded-md px-2 py-1.5 text-sm hover:bg-sidebar-accent',
                                project.slug === current &&
                                    'bg-sidebar-accent font-medium text-sidebar-accent-foreground',
                            )}
                        >
                            <span className={cn('size-2 shrink-0 rounded-full', colorDot[project.color])} />
                            <span className="truncate">{project.name}</span>
                        </PageLink>
                    ))}
                </div>
            )}

            <div className="mt-auto grid gap-2 pt-2">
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
                'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm text-sidebar-foreground/75 transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-loading:animate-pulse dark:text-zinc-400',
                active &&
                    'bg-background font-medium text-foreground shadow-xs ring-1 ring-orange-200 dark:bg-zinc-900 dark:ring-orange-900/70',
            )}
        >
            <Icon className={cn('size-4', active && 'text-orange-600 dark:text-orange-400')} />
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
        <ol className="mb-1 ml-4 grid gap-0.5 border-l border-orange-200/80 pl-2 dark:border-orange-900/60">
            {Object.entries(outline).map(([id, title], index) => (
                <li key={id}>
                    <PageLink
                        href={lessonUrl(id)}
                        aria-current={path === lessonUrl(id) ? 'page' : undefined}
                        className={cn(
                            'flex items-center gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                            path === lessonUrl(id) && 'bg-sidebar-accent font-medium text-foreground',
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
                        'block rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                        path === '/rust/tours' && 'bg-sidebar-accent font-medium text-foreground',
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
                        'block rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                        path === '/rust/reference' && 'bg-sidebar-accent font-medium text-foreground',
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
            <span className="rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground tabular-nums">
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
                        ? 'border-orange-300 bg-orange-50 text-orange-900 dark:border-orange-800 dark:bg-orange-950/70 dark:text-orange-200'
                        : 'bg-card hover:bg-accent',
                )}
            >
                <GraduationCap className="size-4 shrink-0" />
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
