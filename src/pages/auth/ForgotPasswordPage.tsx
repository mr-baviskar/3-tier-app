import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MailCheck } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { DemoModeBanner } from '@/components/auth/DemoModeBanner';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { fieldErrors, forgotSchema } from '@/lib/validation';

export default function ForgotPasswordPage() {
  const { sendPasswordReset, mode } = useAuth();
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    document.title = 'Reset password · Three-Tier Console';
  }, []);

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
      const message = err instanceof Error ? err.message : 'Could not send the reset email';
      setErrors({ form: message });
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <AuthLayout title="Check your inbox" subtitle="If that address has an account, a reset link is on its way.">
        <div className="rounded-lg border border-success/30 bg-success/10 p-4 text-sm text-success">
          <MailCheck className="mb-2 h-5 w-5" />
          We sent a password-reset link to <span className="font-medium">{email}</span>.
          {mode === 'demo' && ' (Demo mode: no email is actually sent.)'}
        </div>
        <Link to="/login" className="mt-6 inline-block text-sm font-medium text-brand hover:underline focus-ring">
          Back to sign in
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we will send you a secure reset link."
      footer={
        <Link to="/login" className="font-medium text-brand hover:underline focus-ring">
          Back to sign in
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
        <Field name="email" label="Email" required error={errors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            aria-invalid={Boolean(errors.email)}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Send reset link
        </Button>
      </form>
    </AuthLayout>
  );
}
