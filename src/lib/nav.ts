import {
  LayoutDashboard,
  Boxes,
  Layers,
  Code2,
  BookOpen,
  BookMarked,
  Gauge,
  PlugZap,
  Settings,
  Coins,
  ShieldCheck,
  ScrollText,
  Rocket,
  Network,
  KeyRound,
  type LucideIcon,
} from 'lucide-react';
import type { TranslationKey } from '@/lib/i18n';

export interface NavItem {
  path: string;
  labelKey: TranslationKey;
  /** Short label for the 5-slot mobile bottom bar (never wraps). */
  shortKey: TranslationKey;
  icon: LucideIcon;
  descKey: TranslationKey;
}

/** Primary console navigation. */
export const NAV_ITEMS: NavItem[] = [
  { path: '/', labelKey: 'cnav.console.label', shortKey: 'cnav.console.short', icon: LayoutDashboard, descKey: 'cnav.console.desc' },
  { path: '/modules', labelKey: 'cnav.modules.label', shortKey: 'cnav.modules.short', icon: Boxes, descKey: 'cnav.modules.desc' },
  { path: '/environments', labelKey: 'cnav.environments.label', shortKey: 'cnav.environments.short', icon: Layers, descKey: 'cnav.environments.desc' },
  { path: '/source', labelKey: 'cnav.source.label', shortKey: 'cnav.source.short', icon: Code2, descKey: 'cnav.source.desc' },
  { path: '/docs', labelKey: 'cnav.docs.label', shortKey: 'cnav.docs.short', icon: BookOpen, descKey: 'cnav.docs.desc' },
  { path: '/manual', labelKey: 'cnav.manual.label', shortKey: 'cnav.manual.short', icon: BookMarked, descKey: 'cnav.manual.desc' },
];

/**
 * The mobile bottom bar shows at most 5 slots. Docs and the User Manual are
 * reachable from the "More" sheet, so they are excluded here (4 dests + More = 5).
 */
export const BOTTOM_NAV_ITEMS: NavItem[] = NAV_ITEMS.filter((i) => i.path !== '/docs' && i.path !== '/manual');

/** Operations surfaces - secondary nav, surfaced in the sidebar and mobile sheet. */
export const OPS_ITEMS: NavItem[] = [
  { path: '/topology', labelKey: 'cnav.topology.label', shortKey: 'cnav.topology.short', icon: Network, descKey: 'cnav.topology.desc' },
  { path: '/costs', labelKey: 'cnav.costs.label', shortKey: 'cnav.costs.short', icon: Coins, descKey: 'cnav.costs.desc' },
  { path: '/security', labelKey: 'cnav.security.label', shortKey: 'cnav.security.short', icon: ShieldCheck, descKey: 'cnav.security.desc' },
  { path: '/logs', labelKey: 'cnav.logs.label', shortKey: 'cnav.logs.short', icon: ScrollText, descKey: 'cnav.logs.desc' },
  { path: '/deployments', labelKey: 'cnav.deployments.label', shortKey: 'cnav.deployments.short', icon: Rocket, descKey: 'cnav.deployments.desc' },
];

/** Account-scoped navigation, shown in the sidebar and the account drawer. */
export const ACCOUNT_ITEMS: NavItem[] = [
  { path: '/dashboard', labelKey: 'cnav.dashboard.label', shortKey: 'cnav.dashboard.short', icon: Gauge, descKey: 'cnav.dashboard.desc' },
  { path: '/connect-aws', labelKey: 'cnav.connections.label', shortKey: 'cnav.connections.short', icon: PlugZap, descKey: 'cnav.connections.desc' },
  { path: '/permissions', labelKey: 'cnav.permissions.label', shortKey: 'cnav.permissions.short', icon: KeyRound, descKey: 'cnav.permissions.desc' },
  { path: '/settings', labelKey: 'cnav.settings.label', shortKey: 'cnav.settings.short', icon: Settings, descKey: 'cnav.settings.desc' },
];

/** Flat list used by breadcrumbs and the command palette. */
export const ALL_NAV_ITEMS: NavItem[] = [...NAV_ITEMS, ...OPS_ITEMS, ...ACCOUNT_ITEMS];
