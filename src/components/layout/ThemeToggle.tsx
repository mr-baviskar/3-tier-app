import { Moon, Sun, Monitor } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useI18n, type TranslationKey } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import type { Theme } from '@/store/useAppStore';

const ORDER: Theme[] = ['light', 'dark', 'system'];
const ICON = { light: Sun, dark: Moon, system: Monitor };
const LABEL_KEY: Record<Theme, TranslationKey> = {
  light: 'account.themeLight',
  dark: 'account.themeDark',
  system: 'account.themeSystem',
};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const { t } = useI18n();
  const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
  const Icon = ICON[theme];
  const vars = { theme: t(LABEL_KEY[theme]), next: t(LABEL_KEY[next]) };

  return (
    <Tooltip content={t('theme.tooltip', vars)}>
      <Button variant="ghost" size="icon" aria-label={t('theme.aria', vars)} onClick={() => setTheme(next)}>
        <Icon className="h-4 w-4" />
      </Button>
    </Tooltip>
  );
}
