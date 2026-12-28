import { Fragment, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, MailCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { DemoModeBanner } from '@/components/auth/DemoModeBanner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

export default function VerifyEmailPage() {
  const { resendVerification, status, mode, user } = useAuth();
  const { t, tParts } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const email = params.get('email') || user?.email || '';
  const [resending, setResending] = useState(false);

  useEffect(() => {
    document.title = t('doc.verify');
  }, [t]);

  // Once the email link is followed and a verified session exists, continue.
  useEffect(() => {
    if (status === 'authenticated' && user?.emailVerified) navigate('/dashboard', { replace: true });
  }, [status, user, navigate]);

  async function resend() {
    if (!email) return;
    setResending(true);
    try {
      await resendVerification(email);
      toast.success(t('verify.sent'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('verify.errorGeneric'));
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout
      title={t('verify.title')}
      subtitle={t('verify.subtitle')}
      footer={
        <Link to="/login" className="font-medium text-brand hover:underline focus-ring">
          {t('forgot.backToSignIn')}
        </Link>
      }
    >
      <DemoModeBanner />
      <div className="rounded-lg border border-border bg-surface p-5">
        <MailCheck className="mb-3 h-6 w-6 text-brand" />
        <p className="text-sm text-fg">
          {tParts(email ? 'verify.bodyWithEmail' : 'verify.bodyNoEmail').map((part, i) =>
            part.type === 'var' ? (
              <span key={i} className="font-medium">
                {email}
              </span>
            ) : (
              <Fragment key={i}>{part.value}</Fragment>
            ),
          )}
        </p>
        <p className="mt-2 text-xs text-muted">
          {mode === 'demo' ? t('verify.demoNote') : t('verify.checkSpam')}
        </p>
      </div>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" className="flex-1" onClick={resend} disabled={resending || !email}>
          {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {resending ? t('verify.resending') : t('verify.resend')}
        </Button>
        <Button className="flex-1" onClick={() => navigate('/dashboard')}>
          {t('verify.continue')}
        </Button>
      </div>
    </AuthLayout>
  );
}
