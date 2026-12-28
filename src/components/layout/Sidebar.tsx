import { NavLink } from 'react-router-dom';
import { Github, PanelLeftClose, PanelLeft, Boxes } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';
import { useI18n } from '@/lib/i18n';
import { ACCOUNT_ITEMS, NAV_ITEMS, OPS_ITEMS, type NavItem } from '@/lib/nav';
import { useAppStore } from '@/store/useAppStore';

export const REPO_URL = 'https://github.com/mr-baviskar/3-tier-app';

function NavSection({
  items,
  label,
  collapsed,
}: {
  items: NavItem[];
  label?: string;
  collapsed: boolean;
}) {
  const { t } = useI18n();
  return (
    <>
      {label && !collapsed && (
        <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-muted">{label}</p>
      )}
      {label && collapsed && <div className="mx-3 my-2 border-t border-border/60" aria-hidden />}
      {items.map((item) => (
        <Tooltip key={item.path} content={`${t(item.labelKey)} - ${t(item.descKey)}`} side={collapsed ? 'right' : 'top'}>
          <NavLink
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition duration-fast focus-ring',
                isActive ? 'bg-brand/10 text-brand' : 'text-muted hover:bg-surface-2 hover:text-fg',
                collapsed && 'justify-center px-0',
              )
            }
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="truncate">{t(item.labelKey)}</span>}
          </NavLink>
        </Tooltip>
      ))}
    </>
  );
}

export function Sidebar() {
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggle = useAppStore((s) => s.toggleSidebar);
  const { t } = useI18n();

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-base md:flex',
        collapsed ? 'w-[68px]' : 'w-64',
      )}
    >
      <div className="flex h-14 items-center gap-2.5 border-b border-border px-4">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand font-semibold text-brand-fg">
          3T
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">Three-Tier Console</p>
            <p className="truncate text-[11px] text-muted">{t('shell.brandSubtitle')}</p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3 pb-4" aria-label={t('shell.primaryAria')}>
        <NavSection items={NAV_ITEMS} collapsed={collapsed} />
        <NavSection items={OPS_ITEMS} label={t('csec.operations')} collapsed={collapsed} />
        <div className="border-t border-border/60 pt-2">
          <NavSection items={ACCOUNT_ITEMS} label={t('csec.account')} collapsed={collapsed} />
        </div>
      </nav>

      <div className="space-y-1 border-t border-border p-3">
        {!collapsed && (
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted transition duration-fast hover:bg-surface-2 hover:text-fg focus-ring"
          >
            <Github className="h-4 w-4" />
            {t('shell.githubRepo')}
          </a>
        )}
        <Tooltip content={collapsed ? t('shell.expandTooltip') : t('shell.collapseTooltip')}>
          <button
            onClick={toggle}
            className={cn(
              'flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted transition duration-fast hover:bg-surface-2 hover:text-fg focus-ring',
              collapsed && 'justify-center px-0',
            )}
            aria-label={collapsed ? t('shell.expandAria') : t('shell.collapseAria')}
          >
            {collapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            {!collapsed && <span>{t('shell.collapse')}</span>}
          </button>
        </Tooltip>
      </div>
    </aside>
  );
}

export function BrandMark() {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand text-brand-fg">
        <Boxes className="h-4 w-4" />
      </div>
      <span className="truncate text-sm font-semibold">Three-Tier</span>
    </div>
  );
}
