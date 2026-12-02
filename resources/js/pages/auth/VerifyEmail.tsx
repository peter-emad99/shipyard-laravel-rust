import { Form, Link } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { Explain } from '@/learn/Explain';

export default function VerifyEmail({ email }: { email: string }) {
    return (
        <Explain id="auth.verify" className="grid gap-6">
            <div className="grid gap-2">
                <h1 className="text-xl font-semibold">Check your inbox</h1>
                <p className="text-sm text-muted-foreground">
                    We sent a verification link to <strong>{email}</strong>. App pages stay locked behind the{' '}
                    <code>RequireVerifiedEmail</code> middleware until you click it. Locally, the link is printed in the
                    server log.
                </p>
            </div>
            <Form action="/verify-email" method="post">
                {({ processing }) => (
                    <Button type="submit" disabled={processing} className="w-full">
                        Resend the link
                    </Button>
                )}
            </Form>
            <Link href="/logout" method="post" as="button" className="text-sm text-muted-foreground hover:underline">
                Log out
            </Link>
        </Explain>
    );
}
