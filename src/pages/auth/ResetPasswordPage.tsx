import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Field } from '@/components/ui/field';
import { PasswordInput, StrengthMeter } from '@/components/ui/password-input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { fieldErrors, resetSchema } from '@/lib/validation';

export default function ResetPasswordPage() {
  const { updatePassword, status } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [values, setValues] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = t('doc.reset');
  }, [t]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = resetSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await updatePassword(parsed.data.password);
      toast.success(t('reset.success'));
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : t('reset.errorGeneric');
      setErrors({ form: message });
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  // A recovery link signs the user in; without a session the link was invalid.
  const linkInvalid = status === 'unauthenticated';

  return (
    <AuthLayout
      title={t('reset.title')}
      subtitle={t('reset.subtitle')}
      footer={
        <Link to="/login" className="font-medium text-brand hover:underline focus-ring">
          {t('forgot.backToSignIn')}
        </Link>
      }
    >
      {linkInvalid ? (
        <div role="alert" className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          {t('reset.invalid')}
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {errors.form && (
            <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
              {errors.form}
            </p>
          )}
          <Field name="password" label={t('reset.newPassword')} required error={errors.password}>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              placeholder={t('reset.passwordPlaceholder')}
              value={values.password}
              aria-invalid={Boolean(errors.password)}
              onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
            />
            {values.password && (
              <div className="pt-1">
                <StrengthMeter password={values.password} />
              </div>
            )}
          </Field>
          <Field name="confirmPassword" label={t('reset.confirmPassword')} required error={errors.confirmPassword}>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder={t('reset.confirmPlaceholder')}
              value={values.confirmPassword}
              aria-invalid={Boolean(errors.confirmPassword)}
              onChange={(e) => setValues((v) => ({ ...v, confirmPassword: e.target.value }))}
            />
          </Field>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? t('reset.updating') : t('reset.update')}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
