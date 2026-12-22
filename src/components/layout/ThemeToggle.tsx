import { Moon, Sun, Monitor } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import type { Theme } from '@/store/useAppStore';

const ORDER: Theme[] = ['light', 'dark', 'system'];
const ICON = { light: Sun, dark: Moon, system: Monitor };

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
  const Icon = ICON[theme];

  return (
    <Tooltip content={`Theme: ${theme} (click for ${next})`}>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Current theme ${theme}. Switch to ${next}.`}
        onClick={() => setTheme(next)}
      >
        <Icon className="h-4 w-4" />
      </Button>
    </Tooltip>
  );
}
