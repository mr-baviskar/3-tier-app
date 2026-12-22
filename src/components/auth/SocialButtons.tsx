import { useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { useAuth, type OAuthProvider } from '@/lib/auth';

/** GitHub mark, drawn in `currentColor` so it inherits the button's text colour. */
function GitHubIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4">
      <path
        fill="currentColor"
        d="M12 .5C5.73.5.5 5.73.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.7.08-.7 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.73 1.27 3.4.97.1-.76.4-1.27.74-1.56-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.41-2.69 5.39-5.25 5.67.41.35.78 1.05.78 2.12v3.14c0 .31.2.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z"
      />
    </svg>
  );
}

/** Google mark keeps its brand colours — it is a provider logo, not decoration. */
function GoogleIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1 7.9-2.9l-3.9-3c-1 .7-2.4 1.2-4 1.2-3 0-5.6-2-6.5-4.8H1.5v3C3.5 21.3 7.4 24 12 24Z" />
      <path fill="#FBBC05" d="M5.5 14.5c-.2-.7-.4-1.4-.4-2.5s.2-1.8.4-2.5v-3H1.5A12 12 0 0 0 0 12c0 1.9.5 3.8 1.5 5.5l4-3Z" />
      <path fill="#EA4335" d="M12 4.8c1.6 0 3.1.6 4.3 1.7l3.2-3.2C17.9 1.2 15.2 0 12 0 7.4 0 3.5 2.7 1.5 6.5l4 3C6.4 6.7 9 4.8 12 4.8Z" />
    </svg>
  );
}

interface Provider {
  id: OAuthProvider;
  name: string;
  icon: ReactNode;
}

const PROVIDERS: Provider[] = [
  { id: 'google', name: 'Google', icon: <GoogleIcon /> },
  { id: 'github', name: 'GitHub', icon: <GitHubIcon /> },
];

/**
 * Social sign-in buttons. OAuth is redirect-based, so these delegate to the
 * provider through Supabase; a provider that is not enabled on the Supabase
 * project surfaces the real error rather than pretending to work.
 */
export function SocialButtons({ verb = 'Continue' }: { verb?: string }) {
  const { signInWithGoogle, signInWithGitHub } = useAuth();
  const [loading, setLoading] = useState<OAuthProvider | null>(null);

  async function run(provider: OAuthProvider) {
    setLoading(provider);
    try {
      await (provider === 'google' ? signInWithGoogle() : signInWithGitHub());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {PROVIDERS.map((provider) => (
        <Tooltip key={provider.id} content={`Redirects to ${provider.name} to sign you in`}>
          <Button
            type="button"
            variant="outline"
            className="h-12 w-full border-border"
            disabled={loading !== null}
            onClick={() => run(provider.id)}
            aria-label={`${verb} with ${provider.name}`}
          >
            {loading === provider.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : provider.icon}
            {loading === provider.id ? 'Redirecting…' : `${verb} with ${provider.name}`}
          </Button>
        </Tooltip>
      ))}
    </div>
  );
}
