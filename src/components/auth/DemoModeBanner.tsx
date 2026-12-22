import { FlaskConical } from 'lucide-react';
import { useAuth } from '@/lib/auth';

/**
 * Shown whenever Supabase env vars are missing. The auth forms still work, but
 * against accounts stored locally in this browser — stated plainly, never a
 * hidden fake.
 */
export function DemoModeBanner() {
  const { mode } = useAuth();
  if (mode !== 'demo') return null;
  return (
    <div
      role="status"
      className="mb-5 flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning"
    >
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p>
        <span className="font-semibold">Local accounts only.</span> Supabase is not configured, so accounts are stored
        in this browser only. Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
        <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to enable real email, Google and password-reset flows.
      </p>
    </div>
  );
}
