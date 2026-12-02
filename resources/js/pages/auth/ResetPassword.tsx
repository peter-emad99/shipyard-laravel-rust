import { Form, Link } from '@inertiajs/react';

import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';

export default function ResetPassword({ token, email, valid }: { token: string; email: string; valid: boolean }) {
    if (!valid) {
        return (
            <div className="grid gap-4 text-center">
                <h1 className="text-xl font-semibold">This link has expired</h1>
                <p className="text-sm text-muted-foreground">Reset links work once and expire after a while.</p>
                <Link href="/forgot-password" className="text-sm font-medium underline">
                    Request a new link
                </Link>
            </div>
        );
    }

    return (
        <Explain id="auth.passwords" className="grid gap-6">
            <h1 className="text-xl font-semibold">Choose a new password</h1>
            <Form action="/reset-password" method="post" className="grid gap-4">
                {({ errors, processing }) => (
                    <>
                        <input type="hidden" name="token" value={token} />
                        <Field label="Email" error={errors.email}>
                            <Input type="email" name="email" defaultValue={email} required />
                        </Field>
                        <Field label="New password" error={errors.password}>
                            <Input type="password" name="password" autoFocus required />
                        </Field>
                        <Field label="Confirm password" error={errors.password_confirmation}>
                            <Input type="password" name="password_confirmation" required />
                        </Field>
                        {errors.token && <p className="text-sm text-destructive">{errors.token}</p>}
                        <Button type="submit" disabled={processing}>
                            Reset password
                        </Button>
                    </>
                )}
            </Form>
        </Explain>
    );
}
