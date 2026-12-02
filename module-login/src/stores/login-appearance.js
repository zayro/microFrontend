import { defineStore } from 'pinia'
import { loginBackgrounds, loginAvatars } from '@/config/login-images'
import { loginModules } from '@/config/login-modules'

export const useLoginAppearance = defineStore('login-appearance', {
  state: () => ({ backgrounds: {}, avatarId: 'default' }),
  getters: {
    avatar: (state) =>
      (loginAvatars.find((image) => image.id === state.avatarId) ?? loginAvatars[0]).image,
    backgroundFor: (state) => (module) => {
      const selected = loginBackgrounds.find((image) => image.id === state.backgrounds?.[module])
      return (
        selected?.image ??
        (loginModules.find((option) => option.value === module) ?? loginModules[0]).background
      )
    },
  },
  actions: {
    setBackground(module, id) {
      if (
        loginModules.some((option) => option.value === module) &&
        loginBackgrounds.some((image) => image.id === id)
      ) {
        this.backgrounds = { ...this.backgrounds, [module]: id }
      }
    },
    resetBackground(module) {
      const next = { ...this.backgrounds }
      delete next[module]
      this.backgrounds = next
    },
    setAvatar(id) {
      if (loginAvatars.some((image) => image.id === id)) this.avatarId = id
    },
  },
  persist: true,
})
