import { defineStore } from 'pinia'
import { EncryptStorage } from 'encrypt-storage'

const SECRET_KEY_STORAGE = 'my secret key'

const encryptStorage = new EncryptStorage(SECRET_KEY_STORAGE, {})

const CryptStorage = {
  setItem(key, state) {
    return encryptStorage.setItem(key, state)
  },
  getItem(key) {
    return JSON.stringify(encryptStorage.getItem(key))
  },
}

/**
 * Conf User
 */

const SETTINGS_LOCAL_STORAGE_KEY_CONF = 'conf'

function readSettings(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key))
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null
  } catch {
    return null
  }
}

const settings_conf = readSettings(SETTINGS_LOCAL_STORAGE_KEY_CONF)

const ConfDefault = settings_conf
  ? settings_conf
  : {
      conf: {},
      author: 'Marlon Zayro Arias Vargas',
      token: '',
      user: {},
    }

export const useConfigStoreRef = defineStore('conf', {
  state: () => ({
    conf: ConfDefault.conf,
    author: ConfDefault.author,
    token: ConfDefault.token,
    user: ConfDefault.user,
  }),
  getters: {
    getPermissions: (state) => state?.conf?.permissions || {},
    getMenu: (state) => state?.conf?.menu || {},
    getInformation: (state) => state?.conf?.information || {},
    getToken: (state) => state?.token || null,
    getCode: (state) => state?.user?.code || null,
    getUser: (state) => state?.user || {},
    getAuthor: (state) => state?.author,
  },
  actions: {
    setConfig(data) {
      // this.conf = { ...this.conf, data }
      this.conf = data
    },
    setToken(value) {
      this.token = value
    },
    setCode(value) {
      this.user.code = value
    },
    setUser(value) {
      this.user = { ...this.user, value }
    },
    resetAll() {
      this.conf = {}
      this.token = null
    },
  },
  persist: {
    enabled: true,
    strategies: [
      {
        storage: localStorage,
      },
    ],
  },
  /*
  persist: {
    enabled: true,
    strategies: [
      { storage: CryptStorage, paths: ['conf'] },
      { key: 'accessToken', storage: localStorage, paths: ['token'] },
      { key: 'author', storage: sessionStorage, paths: ['author'] },
    ],
    // strategies: [{ storage: localStorage, paths: ['conf', 'author',  'token'] }]
  },
  */
})

/**
 * Conf App
 */

const SETTINGS_LOCAL_STORAGE_KEY = 'app'

const settings = readSettings(SETTINGS_LOCAL_STORAGE_KEY)

const AppDefault = settings
  ? settings
  : {
      themeColor: 'blue',
      themeSurfaces: 'zinc',
      themeDark: false,
    }

export const useAppStoreRef = defineStore(SETTINGS_LOCAL_STORAGE_KEY, {
  state: () => ({
    themeSurfaces: AppDefault.themeSurfaces,
    themeColor: AppDefault.themeColor,
    themeDark: AppDefault.themeDark,
  }),
  getters: {
    getThemeSurfaces: (state) => state.themeSurfaces || '',
    getThemeColor: (state) => state.themeColor || '',
    getThemeDark: (state) => state.themeDark || false,
  },
  actions: {
    setThemeSurfaces(value) {
      this.themeSurfaces = value
    },
    setThemeColor(value) {
      this.themeColor = value
    },
    setThemeDark(value) {
      this.themeDark = value
    },
    resetUserConfig() {
      this.themeSurfaces = AppDefault.themeSurfaces
      this.themeColor = AppDefault.themeColor
      this.themeDark = AppDefault.themeDark
    },
  },
  persist: {
    enabled: true,
    strategies: [
      {
        storage: localStorage,
      },
    ],
  },
})
