import { Form, Link } from '@inertiajs/react';

import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Explain } from '@/learn/Explain';

export default function Register() {
    return (
        <Explain id="auth.register" className="grid gap-6">
            <div className="grid gap-1">
                <h1 className="text-xl font-semibold">Create your account</h1>
                <p className="text-sm text-muted-foreground">Signing up starts a durable onboarding workflow.</p>
            </div>

            <Form
                action="/register"
                method="post"
                transform={(data) => ({ ...data, terms: data.terms === '1' })}
                resetOnError={['password', 'password_confirmation']}
                className="grid gap-4"
            >
                {({ errors, processing }) => (
                    <>
                        <Field label="Name" error={errors.name}>
                            <Input name="name" autoComplete="name" autoFocus required />
                        </Field>
                        <Field label="Email" error={errors.email}>
                            <Input type="email" name="email" autoComplete="email" required />
                        </Field>
                        <Field
                            label="Password"
                            error={errors.password}
                            hint="At least 8 characters with letters and numbers."
                        >
                            <Input type="password" name="password" autoComplete="new-password" required />
                        </Field>
                        <Field label="Confirm password" error={errors.password_confirmation}>
                            <Input type="password" name="password_confirmation" autoComplete="new-password" required />
                        </Field>
                        <div className="grid gap-1 text-sm">
                            <div className="flex items-center gap-2">
                                <Checkbox id="terms" name="terms" value="1" aria-invalid={Boolean(errors.terms)} />
                                <Label htmlFor="terms">I accept the (imaginary) terms</Label>
                            </div>
                            {errors.terms && <span className="text-xs text-destructive">{errors.terms}</span>}
                        </div>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Creating…' : 'Create account'}
                        </Button>
                    </>
                )}
            </Form>

            <p className="text-center text-sm text-muted-foreground">
                Already have an account?{' '}
                <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
                    Log in
                </Link>
            </p>
        </Explain>
    );
}
