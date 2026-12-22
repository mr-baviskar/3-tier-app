import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, MailCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { DemoModeBanner } from '@/components/auth/DemoModeBanner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';

export default function VerifyEmailPage() {
  const { resendVerification, status, mode, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const email = params.get('email') || user?.email || '';
  const [resending, setResending] = useState(false);

  useEffect(() => {
    document.title = 'Verify your email · Three-Tier Console';
  }, []);

  // Once the email link is followed and a verified session exists, continue.
  useEffect(() => {
    if (status === 'authenticated' && user?.emailVerified) navigate('/dashboard', { replace: true });
  }, [status, user, navigate]);

  async function resend() {
    if (!email) return;
    setResending(true);
    try {
      await resendVerification(email);
      toast.success('Verification email sent');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not resend the email');
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="One quick step to unlock the dashboard."
      footer={
        <Link to="/login" className="font-medium text-brand hover:underline focus-ring">
          Back to sign in
        </Link>
      }
    >
      <DemoModeBanner />
      <div className="rounded-lg border border-border bg-surface p-5">
        <MailCheck className="mb-3 h-6 w-6 text-brand" />
        <p className="text-sm text-fg">
          We sent a verification link{email ? (
            <>
              {' '}to <span className="font-medium">{email}</span>
            </>
          ) : null}
          . Open it in this browser to finish signing up.
        </p>
        <p className="mt-2 text-xs text-muted">
          {mode === 'demo'
            ? 'Demo mode: no email is actually sent — you are already able to continue.'
            : 'Didn’t get it? Check spam, or resend below.'}
        </p>
      </div>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" className="flex-1" onClick={resend} disabled={resending || !email}>
          {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Resend email
        </Button>
        <Button className="flex-1" onClick={() => navigate('/dashboard')}>
          Continue to dashboard
        </Button>
      </div>
    </AuthLayout>
  );
}
