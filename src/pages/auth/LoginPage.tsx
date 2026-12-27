import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { DemoModeBanner } from '@/components/auth/DemoModeBanner';
import { MagicLinkForm } from '@/components/auth/MagicLinkForm';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { useAuth } from '@/lib/auth';
import { AuthError } from '@/lib/authApi';
import { useFormGuard } from '@/lib/botGuard';
import { fieldErrors, loginSchema } from '@/lib/validation';

export default function LoginPage() {
  const { signIn, status } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/dashboard';
  const guard = useFormGuard();

  const [values, setValues] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  // Seconds left on a server-issued throttle/lockout, ticked down for the user.
  const [retryAfter, setRetryAfter] = useState(0);

  useEffect(() => {
    document.title = 'Sign in · Three-Tier Console';
  }, []);

  useEffect(() => {
    if (retryAfter <= 0) return;
    const id = window.setTimeout(() => setRetryAfter((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [retryAfter]);

  // Already signed in (e.g. clicked a stale link): go straight through.
  useEffect(() => {
    if (status === 'authenticated') navigate(next, { replace: true });
  }, [status, navigate, next]);

  /** Validate a single field on blur so errors appear before submit. */
  function validateField(name: 'email' | 'password') {
    if (!submitted && !values[name]) return;
    const result = loginSchema.shape[name].safeParse(values[name]);
    setErrors((e) => ({ ...e, [name]: result.success ? '' : result.error.issues[0].message }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    // Silently drop automated submissions (honeypot filled or submitted too
    // fast) without touching the auth provider.
    if (guard.looksAutomated()) {
      guard.reset();
      setErrors({ form: 'We could not verify that submission. Please try again.' });
      return;
    }
    setSubmitting(true);
    try {
      await signIn(parsed.data.email, parsed.data.password, remember);
      toast.success('Welcome back');
      navigate(next, { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in failed';
      // The server throttles per IP and locks out per account; surface the wait.
      if (
        err instanceof AuthError &&
        err.retryAfterSec &&
        (err.code === 'ACCOUNT_LOCKED' || err.code === 'RATE_LIMITED')
      ) {
        setRetryAfter(err.retryAfterSec);
      }
      setErrors({ form: message });
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Access the console, connect your AWS account and manage settings."
      footer={
        <>
          New here?{' '}
          <Link to="/signup" className="font-medium text-brand hover:underline focus-ring">
            Create an account
          </Link>
        </>
      }
    >
      <DemoModeBanner />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {/* Honeypot: invisible to humans, irresistible to naive bots. */}
        <input {...guard.honeypotProps} />

        {(errors.form || errors.email || errors.password) && (
          <div
            role="alert"
            aria-live="assertive"
            className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
          >
            <p className="font-medium">{errors.form ?? 'Please fix the highlighted fields.'}</p>
            {retryAfter > 0 && (
              <p className="mt-1 text-xs">
                You can try again in {retryAfter} second{retryAfter === 1 ? '' : 's'}.
              </p>
            )}
            {!errors.form && (
              <ul className="mt-1 list-inside list-disc text-xs">
                {errors.email && <li>{errors.email}</li>}
                {errors.password && <li>{errors.password}</li>}
              </ul>
            )}
          </div>
        )}

        <Field name="email" label="Email" required error={errors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@company.com"
            value={values.email}
            aria-invalid={Boolean(errors.email)}
            onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
            onBlur={() => validateField('email')}
          />
        </Field>

        <Field
          name="password"
          label="Password"
          required
          error={errors.password}
          hint={
            <Link
              to="/forgot-password"
              className="font-medium text-brand hover:underline focus-ring"
            >
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={values.password}
            aria-invalid={Boolean(errors.password)}
            onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
            onBlur={() => validateField('password')}
          />
        </Field>

        <Tooltip content="Keeps you signed in on this device">
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-muted">
            <Checkbox
              checked={remember}
              onCheckedChange={(c) => setRemember(c === true)}
              aria-label="Remember me on this device"
            />
            Remember me
          </label>
        </Tooltip>

        {/* Sticky on phones so the browser bar / keyboard never hides it;
            inline in the flow from small-tablet width up. */}
        <div className="sticky bottom-0 z-10 -mx-5 mt-1 border-t border-border bg-surface px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
          <Button
            type="submit"
            className="w-full"
            disabled={submitting || retryAfter > 0}
            aria-busy={submitting}
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {submitting ? 'Signing in…' : retryAfter > 0 ? `Try again in ${retryAfter}s` : 'Sign in'}
          </Button>
        </div>
      </form>

      <div className="mt-5 border-t border-border pt-4">
        <MagicLinkForm />
      </div>
    </AuthLayout>
  );
}
