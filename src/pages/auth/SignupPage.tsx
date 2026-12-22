import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { DemoModeBanner } from '@/components/auth/DemoModeBanner';
import { SocialButtons } from '@/components/auth/SocialButtons';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput, StrengthMeter } from '@/components/ui/password-input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { useAuth } from '@/lib/auth';
import { AuthError } from '@/lib/authApi';
import { useFormGuard } from '@/lib/botGuard';
import { fieldErrors, signupSchema } from '@/lib/validation';

export default function SignupPage() {
  const { signUp, status } = useAuth();
  const navigate = useNavigate();
  const guard = useFormGuard();

  const [values, setValues] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [accept, setAccept] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  // Seconds left on a server-issued throttle/lockout, ticked down for the user.
  const [retryAfter, setRetryAfter] = useState(0);

  useEffect(() => {
    document.title = 'Create account · Three-Tier Console';
  }, []);

  useEffect(() => {
    if (retryAfter <= 0) return;
    const id = window.setTimeout(() => setRetryAfter((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [retryAfter]);

  useEffect(() => {
    if (status === 'authenticated') navigate('/dashboard', { replace: true });
  }, [status, navigate]);

  const passwordsMatch =
    values.confirmPassword.length > 0 && values.password === values.confirmPassword;

  function validateField(name: 'fullName' | 'email' | 'password' | 'confirmPassword') {
    if (!submitted && !values[name]) return;
    const result = signupSchema.safeParse(values);
    if (result.success) {
      setErrors((e) => ({ ...e, [name]: '' }));
      return;
    }
    const issue = result.error.issues.find((i) => i.path[0] === name);
    setErrors((e) => ({ ...e, [name]: issue?.message ?? '' }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    const parsed = signupSchema.safeParse(values);
    const nextErrors = parsed.success ? {} : fieldErrors(parsed.error);
    if (!accept) nextErrors.terms = 'Please accept the terms to continue';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    if (!parsed.success) return;

    setErrors({});
    // Silently drop automated submissions (honeypot filled or submitted too
    // fast) without creating an account.
    if (guard.looksAutomated()) {
      guard.reset();
      setErrors({ form: 'We could not verify that submission. Please try again.' });
      return;
    }
    setSubmitting(true);
    try {
      const { needsEmailVerification } = await signUp(parsed.data.email, parsed.data.password, parsed.data.fullName);
      if (needsEmailVerification) {
        toast.success('Account created — check your inbox', {
          description: 'Verify your email, then connect your AWS account.',
        });
        navigate(`/verify-email?email=${encodeURIComponent(parsed.data.email)}`, { replace: true });
      } else {
        toast.success('Account created', { description: 'Next step: connect your AWS account.' });
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-up failed';
      // The server throttles per IP; reflect the cooldown before the next try.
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
      title="Create your account"
      subtitle="Free to start. Connect a read-only AWS role whenever you are ready."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand hover:underline focus-ring">
            Sign in
          </Link>
        </>
      }
    >
      <DemoModeBanner />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {/* Honeypot: invisible to humans, irresistible to naive bots. */}
        <input {...guard.honeypotProps} />
        {errors.form && (
          <div
            role="alert"
            className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
          >
            <p>{errors.form}</p>
            {retryAfter > 0 && (
              <p className="mt-1 text-xs">
                You can try again in {retryAfter} second{retryAfter === 1 ? '' : 's'}.
              </p>
            )}
          </div>
        )}

        <Field name="fullName" label="Full name" required error={errors.fullName}>
          <Input
            id="fullName"
            name="fullName"
            autoComplete="name"
            spellCheck={false}
            placeholder="Ada Lovelace"
            value={values.fullName}
            aria-invalid={Boolean(errors.fullName)}
            onChange={(e) => setValues((v) => ({ ...v, fullName: e.target.value }))}
            onBlur={() => validateField('fullName')}
          />
        </Field>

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

        <Field name="password" label="Password" required error={errors.password}>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={values.password}
            aria-invalid={Boolean(errors.password)}
            onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
            onBlur={() => validateField('password')}
          />
          {values.password && (
            <div className="pt-2">
              <StrengthMeter password={values.password} />
            </div>
          )}
        </Field>

        <Field name="confirmPassword" label="Confirm password" required error={errors.confirmPassword}>
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={values.confirmPassword}
            aria-invalid={Boolean(errors.confirmPassword)}
            onChange={(e) => setValues((v) => ({ ...v, confirmPassword: e.target.value }))}
            onBlur={() => validateField('confirmPassword')}
          />
          {passwordsMatch && !errors.confirmPassword && (
            <p className="flex items-center gap-1.5 pt-1 text-xs text-success">
              <Check className="h-3.5 w-3.5" aria-hidden /> Passwords match
            </p>
          )}
        </Field>

        <div className="space-y-1.5">
          <Tooltip content="Required before you can create an account">
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-muted">
              <Checkbox
                className="mt-1"
                checked={accept}
                onCheckedChange={(c) => setAccept(c === true)}
                aria-label="Accept the Terms of Service and Privacy Policy"
              />
              <span>
                I agree to the{' '}
                <Link to="/docs" className="font-medium text-brand hover:underline focus-ring">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="/docs" className="font-medium text-brand hover:underline focus-ring">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          </Tooltip>
          {errors.terms && (
            <p role="alert" className="text-xs text-danger">
              {errors.terms}
            </p>
          )}
        </div>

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
            {submitting
              ? 'Creating account…'
              : retryAfter > 0
                ? `Try again in ${retryAfter}s`
                : 'Create account'}
          </Button>
        </div>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <SocialButtons verb="Sign up" />
    </AuthLayout>
  );
}
