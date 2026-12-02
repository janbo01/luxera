import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STORAGE_KEYS, UI_DEFAULTS } from '../utils/constants'
import type { Palette, Density, HeroVariant } from '../types'

interface UIState {
  palette: Palette
  density: Density
  heroVariant: HeroVariant
  isLoginOpen: boolean
  loginMessage: string | null
  /** Pre-fills the phone field, e.g. with the number typed into the checkout address form. */
  loginPhone: string | null
  /** The product page's sticky buy bar owns the bottom of a phone screen; when it isn't
   *  there (sold-out piece) the bottom nav shows instead. */
  buyBarActive: boolean
  setBuyBarActive: (v: boolean) => void
  setPalette: (palette: Palette) => void
  setDensity: (density: Density) => void
  setHeroVariant: (heroVariant: HeroVariant) => void
  openLogin: (message?: string, phone?: string) => void
  closeLogin: () => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      palette: UI_DEFAULTS.palette,
      density: UI_DEFAULTS.density,
      heroVariant: UI_DEFAULTS.heroVariant,
      isLoginOpen: false,
      loginMessage: null,
      loginPhone: null,
      buyBarActive: false,
      setBuyBarActive: (buyBarActive) => set({ buyBarActive }),
      setPalette: (palette) => set({ palette }),
      setDensity: (density) => set({ density }),
      setHeroVariant: (heroVariant) => set({ heroVariant }),
      openLogin: (message, phone) =>
        set({ isLoginOpen: true, loginMessage: message ?? null, loginPhone: phone ?? null }),
      closeLogin: () => set({ isLoginOpen: false, loginMessage: null, loginPhone: null }),
    }),
    {
      name: STORAGE_KEYS.ui,
      partialize: (state) => ({
        palette: state.palette,
        density: state.density,
        heroVariant: state.heroVariant,
      }),
    },
  ),
)
