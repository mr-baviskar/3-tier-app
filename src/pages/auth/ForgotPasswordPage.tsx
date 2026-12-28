import { Fragment, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MailCheck } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { DemoModeBanner } from '@/components/auth/DemoModeBanner';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { fieldErrors, forgotSchema } from '@/lib/validation';

export default function ForgotPasswordPage() {
  const { sendPasswordReset, mode } = useAuth();
  const { t, tParts } = useI18n();
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    document.title = t('doc.forgot');
  }, [t]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = forgotSchema.safeParse({ email });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await sendPasswordReset(parsed.data.email);
      setSent(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('forgot.errorGeneric');
      setErrors({ form: message });
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <AuthLayout title={t('forgot.sentTitle')} subtitle={t('forgot.sentSubtitle')}>
        <div className="rounded-lg border border-success/30 bg-success/10 p-4 text-sm text-success">
          <MailCheck className="mb-2 h-5 w-5" />
          {tParts('forgot.sentBody').map((part, i) =>
            part.type === 'var' ? (
              <span key={i} className="font-medium">
                {email}
              </span>
            ) : (
              <Fragment key={i}>{part.value}</Fragment>
            ),
          )}
          {mode === 'demo' && t('forgot.demoNote')}
        </div>
        <Link to="/login" className="mt-6 inline-block text-sm font-medium text-brand hover:underline focus-ring">
          {t('forgot.backToSignIn')}
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={t('forgot.title')}
      subtitle={t('forgot.subtitle')}
      footer={
        <Link to="/login" className="font-medium text-brand hover:underline focus-ring">
          {t('forgot.backToSignIn')}
        </Link>
      }
    >
      <DemoModeBanner />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {errors.form && (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
            {errors.form}
          </p>
        )}
        <Field name="email" label={t('auth.email')} required error={errors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={t('auth.emailPlaceholder')}
            value={email}
            aria-invalid={Boolean(errors.email)}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {t('forgot.send')}
        </Button>
      </form>
    </AuthLayout>
  );
}
