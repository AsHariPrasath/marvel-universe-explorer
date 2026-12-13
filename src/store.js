import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * UI state kept in the browser. Spoiler level: 0 = no spoilers (premise only),
 * 1 = light (early story), 2 = full (everything, including endings).
 */
export const useAppStore = create(
  persist(
    (set) => ({
      spoilerLevel: 1,
      beginnerMode: true,
      reduceMotion: false,
      defaultContinuity: '',
      sidebarOpen: true,
      adminToken: '',
      setSpoilerLevel: (spoilerLevel) => set({ spoilerLevel }),
      setBeginnerMode: (beginnerMode) => set({ beginnerMode }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      setDefaultContinuity: (defaultContinuity) => set({ defaultContinuity }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setAdminToken: (adminToken) => set({ adminToken }),
    }),
    {
      name: 'mue-ui',
      partialize: ({ spoilerLevel, beginnerMode, reduceMotion, defaultContinuity, sidebarOpen, adminToken }) => ({ spoilerLevel, beginnerMode, reduceMotion, defaultContinuity, sidebarOpen, adminToken }),
    }
  )
);

export const SPOILER_LEVELS = [
  { value: 0, label: 'No spoilers', hint: 'Premise and setup only' },
  { value: 1, label: 'Light', hint: 'Early story beats' },
  { value: 2, label: 'Full', hint: 'Everything, including endings' },
];
