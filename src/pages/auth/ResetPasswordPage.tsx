import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Field } from '@/components/ui/field';
import { PasswordInput, StrengthMeter } from '@/components/ui/password-input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { fieldErrors, resetSchema } from '@/lib/validation';

export default function ResetPasswordPage() {
  const { updatePassword, status } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Set new password · Three-Tier Console';
  }, []);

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
      toast.success('Password updated');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not update the password';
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
      title="Set a new password"
      subtitle="Choose a strong password you have not used before."
      footer={
        <Link to="/login" className="font-medium text-brand hover:underline focus-ring">
          Back to sign in
        </Link>
      }
    >
      {linkInvalid ? (
        <div role="alert" className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          This reset link is invalid or has expired. Request a new one from the sign-in page.
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {errors.form && (
            <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
              {errors.form}
            </p>
          )}
          <Field name="password" label="New password" required error={errors.password}>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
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
          <Field name="confirmPassword" label="Confirm password" required error={errors.confirmPassword}>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={values.confirmPassword}
              aria-invalid={Boolean(errors.confirmPassword)}
              onChange={(e) => setValues((v) => ({ ...v, confirmPassword: e.target.value }))}
            />
          </Field>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
