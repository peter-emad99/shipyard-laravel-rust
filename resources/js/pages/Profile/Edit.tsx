import { Form, Link, router, useForm, usePage, WhenMounted } from '@inertiajs/react';
import { KeyRound } from 'lucide-react';

import { Avatar } from '@/components/Avatar';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Field } from '@/components/Field';
import { OptionSelect } from '@/components/OptionSelect';
import { PageHeader, Panel } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Explain } from '@/learn/Explain';
import type { Preferences, UserSummary } from '@/types';

interface Props {
    profile: UserSummary;
    has_api_token: boolean;
    must_verify: boolean;
    preferences: Preferences;
}

export default function Edit({ profile, has_api_token, must_verify, preferences }: Props) {
    return (
        <>
            <PageHeader
                title="Profile & settings"
                description="Each form below has its own error bag, so their validation errors never mix."
            />

            {must_verify && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    Your email address isn't verified yet.
                    <Link href="/verify-email" method="post" as="button" className="font-medium underline">
                        Resend verification link
                    </Link>
                </div>
            )}

            <div className="grid max-w-5xl gap-6 lg:grid-cols-2">
                <Explain id="profile.update">
                    <Panel title="Profile">
                        <Form
                            action="/profile"
                            method="post"
                            errorBag="profile"
                            options={{ preserveScroll: true }}
                            transform={(data) => {
                                const { avatar, ...rest } = data;
                                return avatar instanceof File && avatar.size > 0 ? { ...rest, avatar } : rest;
                            }}
                            className="grid gap-4"
                        >
                            {({ errors, processing, progress }) => (
                                <>
                                    <div className="flex items-center gap-4">
                                        <Avatar user={profile} className="size-14 text-base" />
                                        <Field
                                            label="Avatar"
                                            error={errors.avatar}
                                            hint="PNG or JPG up to 2 MB, stored on the public disk."
                                            className="flex-1"
                                        >
                                            <Input type="file" name="avatar" accept="image/*" className="text-xs" />
                                        </Field>
                                    </div>
                                    {progress && <progress value={progress.percentage} max={100} className="w-full" />}
                                    <Field label="Name" error={errors.name}>
                                        <Input name="name" defaultValue={profile.name} />
                                    </Field>
                                    <Field
                                        label="Email"
                                        error={errors.email}
                                        hint="Changing it sends a new verification link."
                                    >
                                        <Input type="email" name="email" defaultValue={profile.email} />
                                    </Field>
                                    <Button type="submit" disabled={processing} className="justify-self-start">
                                        Save profile
                                    </Button>
                                </>
                            )}
                        </Form>
                    </Panel>
                </Explain>

                <Explain id="layout.learning">
                    <Panel title="Preferences">
                        <PreferencesForm preferences={preferences} />
                    </Panel>
                </Explain>

                <Explain id="profile.security">
                    <Panel title="Password">
                        <Form
                            action="/password"
                            method="put"
                            errorBag="password"
                            resetOnSuccess
                            resetOnError
                            options={{ preserveScroll: true }}
                            className="grid gap-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <Field label="Current password" error={errors.current_password}>
                                        <Input
                                            type="password"
                                            name="current_password"
                                            autoComplete="current-password"
                                        />
                                    </Field>
                                    <Field label="New password" error={errors.password}>
                                        <Input type="password" name="password" autoComplete="new-password" />
                                    </Field>
                                    <Field label="Confirm new password" error={errors.password_confirmation}>
                                        <Input
                                            type="password"
                                            name="password_confirmation"
                                            autoComplete="new-password"
                                        />
                                    </Field>
                                    <Button type="submit" disabled={processing} className="justify-self-start">
                                        Update password
                                    </Button>
                                </>
                            )}
                        </Form>
                    </Panel>
                </Explain>

                <Explain id="profile.api">
                    <Panel title="API access">
                        <ApiToken hasToken={has_api_token} />
                    </Panel>
                </Explain>

                <Explain id="profile.security">
                    <Panel title="Other browser sessions">
                        <Form
                            action="/other-sessions"
                            method="delete"
                            errorBag="sessions"
                            resetOnSuccess
                            options={{ preserveScroll: true }}
                            className="grid gap-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <p className="text-sm text-muted-foreground">
                                        Log out everywhere else. Confirm with your password.
                                    </p>
                                    <Field label="Password" error={errors.password}>
                                        <Input type="password" name="password" />
                                    </Field>
                                    <Button
                                        type="submit"
                                        variant="outline"
                                        disabled={processing}
                                        className="justify-self-start"
                                    >
                                        Log out other sessions
                                    </Button>
                                </>
                            )}
                        </Form>
                    </Panel>
                </Explain>

                <Panel title="Delete account" className="border-red-200 dark:border-red-900">
                    <DeleteAccount />
                </Panel>
            </div>
        </>
    );
}

function DeleteAccount() {
    const form = useForm({ password: '' });

    return (
        <div className="grid gap-4">
            <p className="text-sm text-muted-foreground">This removes your account and signs you out.</p>
            <Field label="Password" error={form.errors.password}>
                <Input
                    type="password"
                    autoComplete="current-password"
                    value={form.data.password}
                    onChange={(event) => form.setData('password', event.target.value)}
                />
            </Field>
            <ConfirmDialog
                title="Delete your account?"
                description="Your account is removed and you’re signed out. This can’t be undone."
                action="Delete account"
                onConfirm={() =>
                    form.delete('/profile', {
                        errorBag: 'delete',
                        preserveScroll: true,
                        onError: () => form.reset(),
                    })
                }
            >
                <Button
                    variant="destructive"
                    disabled={form.processing || !form.data.password}
                    className="justify-self-start"
                >
                    Delete account
                </Button>
            </ConfirmDialog>
        </div>
    );
}

function PreferencesForm({ preferences }: { preferences: Preferences }) {
    const form = useForm({ theme: preferences.theme, digest: preferences.digest });

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                form.patch('/preferences', { preserveScroll: true });
            }}
            className="grid gap-4"
        >
            <Field label="Theme">
                <OptionSelect
                    options={[
                        { value: 'system', label: 'System' },
                        { value: 'light', label: 'Light' },
                        { value: 'dark', label: 'Dark' },
                    ]}
                    value={form.data.theme}
                    onValueChange={(theme) => form.setData('theme', theme as Preferences['theme'])}
                />
            </Field>
            <div className="flex items-start gap-3">
                <Switch
                    id="digest"
                    checked={form.data.digest}
                    onCheckedChange={(digest) => form.setData('digest', digest)}
                />
                <div className="grid gap-1.5">
                    <Label htmlFor="digest">Email me a daily digest of tasks due soon</Label>
                    <p className="text-xs text-muted-foreground">
                        Off means due-soon notices only go to your Inbox: <code>DueSoonNotice::channels</code> checks
                        this per user.
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-3">
                <Button type="submit" disabled={form.processing || !form.isDirty}>
                    Save preferences
                </Button>
                {form.recentlySuccessful && <span className="text-sm text-emerald-600">Saved ✓</span>}
            </div>
        </form>
    );
}

function ApiToken({ hasToken }: { hasToken: boolean }) {
    const { flash } = usePage();
    const token = typeof flash.api_token === 'string' ? flash.api_token : null;

    return (
        <div className="grid gap-4">
            <p className="text-sm text-muted-foreground">
                A personal token for <code>/api/me</code>, <code>/api/tasks</code>, and{' '}
                <code>POST /api/tasks/:id/completion</code>. Only a SHA-256 hash is stored.
            </p>
            {token && (
                <div className="grid gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                    <p className="font-medium">Copy it now. It won't be shown again:</p>
                    <code className="rounded bg-white/70 px-2 py-1 font-mono text-xs break-all dark:bg-black/30">
                        {token}
                    </code>
                    <code className="rounded bg-zinc-900 px-2 py-1.5 font-mono text-[11px] break-all text-zinc-100">
                        curl -H "Authorization: Bearer {token}"{' '}
                        <WhenMounted>{() => window.location.origin}</WhenMounted>/api/tasks
                    </code>
                </div>
            )}
            <div className="flex gap-2">
                <Button onClick={() => router.post('/api-token', {}, { preserveScroll: true })}>
                    <KeyRound /> {hasToken ? 'Regenerate token' : 'Generate token'}
                </Button>
                {hasToken && (
                    <Button variant="outline" onClick={() => router.delete('/api-token', { preserveScroll: true })}>
                        Revoke
                    </Button>
                )}
            </div>
        </div>
    );
}
