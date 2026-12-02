import { Form, Link } from '@inertiajs/react';

import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Explain } from '@/learn/Explain';

export default function Login() {
    return (
        <Explain id="auth.login" className="grid gap-6">
            <div className="grid gap-1">
                <h1 className="text-xl font-semibold">Welcome back</h1>
                <p className="text-sm text-muted-foreground">Log in to your Shipyard workspace.</p>
            </div>

            <Form
                action="/login"
                method="post"
                transform={(data) => ({ ...data, remember: data.remember === '1' })}
                resetOnError={['password']}
                className="grid gap-4"
            >
                {({ errors, processing }) => (
                    <>
                        <Field label="Email" error={errors.email}>
                            <Input
                                type="email"
                                name="email"
                                defaultValue="test@example.com"
                                autoComplete="email"
                                autoFocus
                                required
                            />
                        </Field>
                        <Field label="Password" error={errors.password}>
                            <Input
                                type="password"
                                name="password"
                                defaultValue="password"
                                autoComplete="current-password"
                                required
                            />
                        </Field>
                        <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                                <Checkbox id="remember" name="remember" value="1" />
                                <Label htmlFor="remember">Remember me</Label>
                            </div>
                            <Link
                                href="/forgot-password"
                                className="text-muted-foreground underline-offset-4 hover:underline"
                            >
                                Forgot password?
                            </Link>
                        </div>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Logging in…' : 'Log in'}
                        </Button>
                    </>
                )}
            </Form>

            <p className="text-center text-sm text-muted-foreground">
                New here?{' '}
                <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
                    Create an account
                </Link>
            </p>
        </Explain>
    );
}
