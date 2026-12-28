import { Fragment } from 'react';
import { FlaskConical } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

/** The env var names substituted into the translated `{url}` / `{key}` tokens. */
const ENV_VARS: Record<string, string> = {
  url: 'NEXT_PUBLIC_SUPABASE_URL',
  key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
};

/**
 * Shown whenever Supabase env vars are missing. The auth forms still work, but
 * against accounts stored locally in this browser - stated plainly, never a
 * hidden fake.
 */
export function DemoModeBanner() {
  const { mode } = useAuth();
  const { t, tParts } = useI18n();
  if (mode !== 'demo') return null;
  return (
    <div
      role="status"
      className="mb-5 flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning"
    >
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p>
        <span className="font-semibold">{t('demo.title')}</span>{' '}
        {tParts('demo.body').map((part, i) =>
          part.type === 'var' ? (
            <code key={i}>{ENV_VARS[part.value] ?? part.value}</code>
          ) : (
            <Fragment key={i}>{part.value}</Fragment>
          ),
        )}
      </p>
    </div>
  );
}
