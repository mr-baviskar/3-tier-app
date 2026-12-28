import { Fragment, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { DemoModeBanner } from '@/components/auth/DemoModeBanner';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput, StrengthMeter } from '@/components/ui/password-input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { AuthError } from '@/lib/authApi';
import { useFormGuard } from '@/lib/botGuard';
import { fieldErrors, signupSchema } from '@/lib/validation';

export default function SignupPage() {
  const { signUp, status } = useAuth();
  const { t, tParts } = useI18n();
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
    document.title = t('doc.signup');
  }, [t]);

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
    if (!accept) nextErrors.terms = t('signup.termsRequired');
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
      setErrors({ form: t('signup.unverified') });
      return;
    }
    setSubmitting(true);
    try {
      const { needsEmailVerification } = await signUp(parsed.data.email, parsed.data.password, parsed.data.fullName);
      if (needsEmailVerification) {
        toast.success(t('signup.createdVerify'), {
          description: t('signup.createdVerifyDesc'),
        });
        navigate(`/verify-email?email=${encodeURIComponent(parsed.data.email)}`, { replace: true });
      } else {
        toast.success(t('signup.created'), { description: t('signup.createdDesc') });
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : t('signup.errorGeneric');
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
      title={t('signup.title')}
      subtitle={t('signup.subtitle')}
      footer={
        <>
          {t('signup.haveAccount')}{' '}
          <Link to="/login" className="font-medium text-brand hover:underline focus-ring">
            {t('signup.signIn')}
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
              <p className="mt-1 text-xs">{t('login.retryHint', { seconds: retryAfter })}</p>
            )}
          </div>
        )}

        <Field name="fullName" label={t('signup.fullName')} required error={errors.fullName}>
          <Input
            id="fullName"
            name="fullName"
            autoComplete="name"
            spellCheck={false}
            placeholder={t('signup.namePlaceholder')}
            value={values.fullName}
            aria-invalid={Boolean(errors.fullName)}
            onChange={(e) => setValues((v) => ({ ...v, fullName: e.target.value }))}
            onBlur={() => validateField('fullName')}
          />
        </Field>

        <Field name="email" label={t('auth.email')} required error={errors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={t('auth.emailPlaceholder')}
            value={values.email}
            aria-invalid={Boolean(errors.email)}
            onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
            onBlur={() => validateField('email')}
          />
        </Field>

        <Field name="password" label={t('auth.password')} required error={errors.password}>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder={t('signup.passwordPlaceholder')}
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

        <Field name="confirmPassword" label={t('signup.confirmPassword')} required error={errors.confirmPassword}>
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder={t('signup.confirmPlaceholder')}
            value={values.confirmPassword}
            aria-invalid={Boolean(errors.confirmPassword)}
            onChange={(e) => setValues((v) => ({ ...v, confirmPassword: e.target.value }))}
            onBlur={() => validateField('confirmPassword')}
          />
          {passwordsMatch && !errors.confirmPassword && (
            <p className="flex items-center gap-1.5 pt-1 text-xs text-success">
              <Check className="h-3.5 w-3.5" aria-hidden /> {t('signup.passwordsMatch')}
            </p>
          )}
        </Field>

        <div className="space-y-1.5">
          <Tooltip content={t('signup.agreeTooltip')}>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-muted">
              <Checkbox
                className="mt-1"
                checked={accept}
                onCheckedChange={(c) => setAccept(c === true)}
                aria-label={t('signup.agreeAria')}
              />
              <span>
                {tParts('signup.agree').map((part, i) => {
                  if (part.type !== 'var') return <Fragment key={i}>{part.value}</Fragment>;
                  const label = part.value === 'terms' ? t('signup.terms') : t('signup.privacy');
                  return (
                    <Link key={i} to="/docs" className="font-medium text-brand hover:underline focus-ring">
                      {label}
                    </Link>
                  );
                })}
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
              ? t('signup.creating')
              : retryAfter > 0
                ? t('login.tryAgainIn', { seconds: retryAfter })
                : t('signup.submit')}
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
