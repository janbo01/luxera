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
  /** Send the code to loginPhone straight away: the number was already typed elsewhere. */
  loginAutoSend: boolean
  setPalette: (palette: Palette) => void
  setDensity: (density: Density) => void
  setHeroVariant: (heroVariant: HeroVariant) => void
  openLogin: (message?: string, phone?: string, autoSend?: boolean) => void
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
      loginAutoSend: false,
      setPalette: (palette) => set({ palette }),
      setDensity: (density) => set({ density }),
      setHeroVariant: (heroVariant) => set({ heroVariant }),
      openLogin: (message, phone, autoSend) =>
        set({
          isLoginOpen: true,
          loginMessage: message ?? null,
          loginPhone: phone ?? null,
          loginAutoSend: !!autoSend && !!phone,
        }),
      closeLogin: () =>
        set({ isLoginOpen: false, loginMessage: null, loginPhone: null, loginAutoSend: false }),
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
