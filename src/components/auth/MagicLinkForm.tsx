import { useState, type FormEvent } from 'react';
import { Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/lib/auth';
import { isProxyUnavailable } from '@/lib/authApi';
import { magicLinkSchema } from '@/lib/validation';

/**
 * Passwordless sign-in: email the user a one-time link. Uses the same
 * rate-limited API as the password flow, so link requests cannot be used to
 * spam an address.
 */
export function MagicLinkForm() {
  const { sendMagicLink, mode } = useAuth();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = magicLinkSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setError('');
    setSending(true);
    try {
      await sendMagicLink(parsed.data.email);
      setSent(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not send the link';
      setError(message);
      if (!isProxyUnavailable(err)) toast.error(message);
    } finally {
      setSending(false);
    }
  }

  if (!open) {
    return (
      <Tooltip content="Sign in with a one-time link instead of a password">
        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={() => setOpen(true)}
          aria-expanded={false}
        >
          <Mail className="h-4 w-4" aria-hidden />
          Email me a sign-in link
        </Button>
      </Tooltip>
    );
  }

  if (sent) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-md border border-success/30 bg-success/10 p-3 text-sm text-fg"
      >
        <p className="font-medium">Check your inbox</p>
        <p className="mt-1 text-muted">
          If an account exists for {email}, a sign-in link is on its way. The link expires shortly, so use it
          soon.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-2">
      <label htmlFor="magic-email" className="text-sm text-muted">
        Sign-in link email
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="magic-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@company.com"
          className="min-w-0 flex-1"
          value={email}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'magic-email-error' : undefined}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button type="submit" variant="outline" className="h-11 shrink-0 border-border sm:w-auto" disabled={sending || mode === 'demo'}>
          {sending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {sending ? 'Sending…' : 'Send link'}
        </Button>
      </div>
      {error && (
        <p id="magic-email-error" role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
