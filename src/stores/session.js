import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useSession = create((set) => ({
  user: undefined, // undefined = belum diperiksa, null = belum masuk
  setUser: (user) => set({ user }),
}))

/** Periode kerja yang dipilih di topbar; null = ikuti periode aktif. */
export const usePeriodStore = create(persist((set) => ({
  selected: null,
  setSelected: (selected) => set({ selected }),
}), { name: 'iums-period' }))

export const useLayout = create(persist((set) => ({
  collapsed: false,
  mobileOpen: false,
  toggle: () => set((s) => ({ collapsed: !s.collapsed })),
  setMobileOpen: (mobileOpen) => set({ mobileOpen }),
}), { name: 'iums-layout', partialize: ({ collapsed }) => ({ collapsed }) }))
