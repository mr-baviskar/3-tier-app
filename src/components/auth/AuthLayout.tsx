import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { Container } from '@/components/common/Container';
import { Tooltip } from '@/components/ui/tooltip';
import { useI18n } from '@/lib/i18n';

/**
 * Centred auth screen. A single 420px card sits inside the shared <Container>
 * so the form never touches the screen edges; the header row keeps "Back" on
 * the left (44x44) and the theme toggle on the right. Top-aligned on phones,
 * gently centred once there is vertical room.
 */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="pt-[env(safe-area-inset-top)]">
        <Container width="auth" className="flex h-14 items-center justify-between">
          <Tooltip content={t('auth.backTooltip')}>
            <Link
              to="/welcome"
              className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted transition duration-base hover:bg-surface-2 hover:text-fg focus-ring"
              aria-label={t('auth.back')}
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Tooltip>
          <div className="flex items-center gap-1.5">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </Container>
      </header>

      <main className="flex flex-1 flex-col justify-start pb-10 pt-2 sm:justify-center sm:py-8">
        <Container width="auth">
          <div className="w-full rounded-lg border border-border bg-surface p-5 shadow-card sm:p-6">
            <div className="mb-5 space-y-1.5">
              <h1 className="text-fluid-h2 font-semibold text-fg">{title}</h1>
              {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
            </div>
            {children}
          </div>
          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
        </Container>
      </main>
    </div>
  );
}
