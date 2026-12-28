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

export interface NavItem {
  path: string;
  label: string;
  /** Short label for the 5-slot mobile bottom bar (never wraps). */
  shortLabel: string;
  icon: LucideIcon;
  description: string;
}

/** Primary console navigation. */
export const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'Console', shortLabel: 'Console', icon: LayoutDashboard, description: 'Metrics, health & real resources' },
  { path: '/modules', label: 'Modules', shortLabel: 'Modules', icon: Boxes, description: 'Terraform module explorer' },
  { path: '/environments', label: 'Environments', shortLabel: 'Envs', icon: Layers, description: 'Compare environments & estimate cost' },
  { path: '/source', label: 'Source', shortLabel: 'Source', icon: Code2, description: 'Source code viewer & API sandbox' },
  { path: '/docs', label: 'Docs', shortLabel: 'Docs', icon: BookOpen, description: 'Guides, playbooks & onboarding' },
  { path: '/manual', label: 'User Manual', shortLabel: 'Manual', icon: BookMarked, description: 'Interactive guide to using the console' },
];

/**
 * The mobile bottom bar shows at most 5 slots. Docs and the User Manual are
 * reachable from the "More" sheet, so they are excluded here (4 dests + More = 5).
 */
export const BOTTOM_NAV_ITEMS: NavItem[] = NAV_ITEMS.filter((i) => i.path !== '/docs' && i.path !== '/manual');

/** Operations surfaces — secondary nav, surfaced in the sidebar and mobile sheet. */
export const OPS_ITEMS: NavItem[] = [
  { path: '/topology', label: 'Topology', shortLabel: 'Topology', icon: Network, description: 'Architecture diagram & layers' },
  { path: '/costs', label: 'Cost Explorer', shortLabel: 'Costs', icon: Coins, description: 'Spend, forecast & savings' },
  { path: '/security', label: 'Security', shortLabel: 'Security', icon: ShieldCheck, description: 'Findings, network & IAM posture' },
  { path: '/logs', label: 'Logs', shortLabel: 'Logs', icon: ScrollText, description: 'Log & event stream' },
  { path: '/deployments', label: 'Deployments', shortLabel: 'Deploys', icon: Rocket, description: 'CI/CD pipeline & rollbacks' },
];

/** Account-scoped navigation, shown in the sidebar and the account drawer. */
export const ACCOUNT_ITEMS: NavItem[] = [
  { path: '/dashboard', label: 'Dashboard', shortLabel: 'Account', icon: Gauge, description: 'Connected account overview' },
  { path: '/connect-aws', label: 'Connections', shortLabel: 'Connect', icon: PlugZap, description: 'Link a read-only AWS account' },
  { path: '/permissions', label: 'Permissions', shortLabel: 'Perms', icon: KeyRound, description: 'Required read-only IAM actions' },
  { path: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings, description: 'Profile, appearance & security' },
];

/** Flat list used by breadcrumbs and the command palette. */
export const ALL_NAV_ITEMS: NavItem[] = [...NAV_ITEMS, ...OPS_ITEMS, ...ACCOUNT_ITEMS];
