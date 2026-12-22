import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { InfraEvent } from '@/lib/api';

export type Theme = 'light' | 'dark' | 'system';

export interface SavedRequest {
  id: string;
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
  at: string;
}

interface AppState {
  // appearance
  theme: Theme;
  setTheme: (t: Theme) => void;

  // navigation chrome
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;

  // personalization
  favorites: string[];
  toggleFavorite: (moduleName: string) => void;
  recents: { path: string; label: string; at: number }[];
  pushRecent: (r: { path: string; label: string }) => void;
  tourSeen: boolean;
  setTourSeen: (v: boolean) => void;

  // notifications
  notifications: InfraEvent[];
  pushNotification: (n: InfraEvent) => void;
  clearNotifications: () => void;

  // safety: auto sign-out after this many idle minutes (0 = never)
  sessionTimeoutMin: number;
  setSessionTimeoutMin: (minutes: number) => void;

  // api sandbox + terminal persistence
  savedRequests: SavedRequest[];
  saveRequest: (r: Omit<SavedRequest, 'id' | 'at'>) => void;
  removeRequest: (id: string) => void;
  terminalHistory: string[];
  pushTerminalHistory: (cmd: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),

      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      commandOpen: false,
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      shortcutsOpen: false,
      setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),

      favorites: [],
      toggleFavorite: (moduleName) =>
        set((s) => ({
          favorites: s.favorites.includes(moduleName)
            ? s.favorites.filter((m) => m !== moduleName)
            : [...s.favorites, moduleName],
        })),
      recents: [],
      pushRecent: ({ path, label }) =>
        set((s) => ({
          recents: [{ path, label, at: Date.now() }, ...s.recents.filter((r) => r.path !== path)].slice(0, 6),
        })),
      tourSeen: false,
      setTourSeen: (tourSeen) => set({ tourSeen }),

      notifications: [],
      pushNotification: (n) =>
        set((s) => ({ notifications: [n, ...s.notifications].slice(0, 30) })),
      clearNotifications: () => set({ notifications: [] }),

      sessionTimeoutMin: 30,
      setSessionTimeoutMin: (sessionTimeoutMin) => set({ sessionTimeoutMin }),

      savedRequests: [],
      saveRequest: (r) =>
        set((s) => ({
          savedRequests: [
            { ...r, id: `${Date.now()}`, at: new Date().toISOString() },
            ...s.savedRequests,
          ].slice(0, 20),
        })),
      removeRequest: (id) => set((s) => ({ savedRequests: s.savedRequests.filter((r) => r.id !== id) })),

      terminalHistory: [],
      pushTerminalHistory: (cmd) =>
        set((s) => ({ terminalHistory: [...s.terminalHistory.filter((c) => c !== cmd), cmd].slice(-50) })),
    }),
    {
      name: 't3.app',
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        favorites: s.favorites,
        recents: s.recents,
        tourSeen: s.tourSeen,
        sessionTimeoutMin: s.sessionTimeoutMin,
        savedRequests: s.savedRequests,
        terminalHistory: s.terminalHistory,
      }),
    },
  ),
);
