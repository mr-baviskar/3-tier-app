import { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Boxes,
  BookOpen,
  Moon,
  Sun,
  Keyboard,
  type LucideIcon,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useI18n } from '@/lib/i18n';
import { ACCOUNT_ITEMS, NAV_ITEMS, OPS_ITEMS } from '@/lib/nav';
import { api } from '@/lib/api';
import { DOCS } from '@/data/docs';

export function CommandPalette() {
  const open = useAppStore((s) => s.commandOpen);
  const setOpen = useAppStore((s) => s.setCommandOpen);
  const setTheme = useAppStore((s) => s.setTheme);
  const setShortcutsOpen = useAppStore((s) => s.setShortcutsOpen);
  const pushRecent = useAppStore((s) => s.pushRecent);
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { t } = useI18n();

  const { data: modules } = useQuery({
    queryKey: ['modules', 'all'],
    queryFn: () => api.modules(),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (!open) setSearch('');
  }, [open]);

  function go(path: string, label: string) {
    pushRecent({ path, label });
    navigate(path);
    setOpen(false);
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label={t('palette.label')}
      shouldFilter
      // The positioning belongs on the dialog content element (the one carrying
      // role="dialog"); styling the inner Command instead leaves the dialog
      // wrapper zero-sized and invisible to assistive tech.
      contentClassName="fixed left-1/2 top-[18%] z-[60] w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-surface shadow-pop"
      overlayClassName="fixed inset-0 z-[55] bg-black/50 backdrop-blur-sm"
    >
      <Command.Input
        value={search}
        onValueChange={setSearch}
        placeholder={t('palette.placeholder')}
        className="w-full border-b border-border bg-transparent px-4 py-3.5 text-sm text-fg placeholder:text-muted focus:outline-none"
      />
      <Command.List className="max-h-[60vh] overflow-auto p-2">
        <Command.Empty className="px-3 py-8 text-center text-sm text-muted">
          {t('palette.empty', { query: search })}
        </Command.Empty>

        <Group heading={t('palette.groupNavigation')}>
          {NAV_ITEMS.map((item) => (
            <Item key={item.path} icon={item.icon} label={t(item.labelKey)} hint={t(item.descKey)} onSelect={() => go(item.path, t(item.labelKey))} />
          ))}
        </Group>

        <Group heading={t('palette.groupOperations')}>
          {OPS_ITEMS.map((item) => (
            <Item key={item.path} icon={item.icon} label={t(item.labelKey)} hint={t(item.descKey)} onSelect={() => go(item.path, t(item.labelKey))} />
          ))}
        </Group>

        <Group heading={t('palette.groupAccount')}>
          {ACCOUNT_ITEMS.map((item) => (
            <Item key={item.path} icon={item.icon} label={t(item.labelKey)} hint={t(item.descKey)} onSelect={() => go(item.path, t(item.labelKey))} />
          ))}
        </Group>

        <Group heading={t('palette.groupActions')}>
          <Item icon={Moon} label={t('palette.darkTheme')} onSelect={() => { setTheme('dark'); setOpen(false); }} />
          <Item icon={Sun} label={t('palette.lightTheme')} onSelect={() => { setTheme('light'); setOpen(false); }} />
          <Item icon={Keyboard} label={t('palette.shortcuts')} onSelect={() => { setShortcutsOpen(true); setOpen(false); }} />
        </Group>

        {modules?.modules?.length ? (
          <Group heading={t('palette.groupModules')}>
            {modules.modules.map((m) => (
              <Item
                key={m.name}
                icon={Boxes}
                label={m.title}
                hint={m.category}
                onSelect={() => go(`/modules?module=${m.name}`, m.title)}
              />
            ))}
          </Group>
        ) : null}

        <Group heading={t('palette.groupDocs')}>
          {DOCS.map((d) => (
            <Item
              key={d.id}
              icon={BookOpen}
              label={d.title}
              hint={d.description}
              onSelect={() => go(`/docs?doc=${d.id}`, d.title)}
            />
          ))}
        </Group>
      </Command.List>
    </Command.Dialog>
  );
}

function Group({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <Command.Group
      heading={heading}
      className="px-1 py-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted"
    >
      {children}
    </Command.Group>
  );
}

function Item({
  icon: Icon,
  label,
  hint,
  onSelect,
}: {
  icon: LucideIcon;
  label: string;
  hint?: string;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm text-fg data-[selected=true]:bg-surface-2 aria-selected:bg-surface-2"
    >
      <Icon className="h-4 w-4 shrink-0 text-muted" />
      <span className="flex-1 truncate">{label}</span>
      {hint && <span className="truncate text-xs text-muted">{hint}</span>}
    </Command.Item>
  );
}
