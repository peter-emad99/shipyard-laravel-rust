import { Form, Link } from '@inertiajs/react';

import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';

export default function ForgotPassword() {
    return (
        <Explain id="auth.passwords" className="grid gap-6">
            <div className="grid gap-1">
                <h1 className="text-xl font-semibold">Reset your password</h1>
                <p className="text-sm text-muted-foreground">
                    We'll email you a link. With <code>MAIL_MAILER=log</code> it shows up in the server log.
                </p>
            </div>
            <Form action="/forgot-password" method="post" className="grid gap-4">
                {({ errors, processing }) => (
                    <>
                        <Field label="Email" error={errors.email}>
                            <Input type="email" name="email" autoFocus required />
                        </Field>
                        <Button type="submit" disabled={processing}>
                            Email me a reset link
                        </Button>
                    </>
                )}
            </Form>
            <Link href="/login" className="text-center text-sm text-muted-foreground hover:underline">
                Back to login
            </Link>
        </Explain>
    );
}
