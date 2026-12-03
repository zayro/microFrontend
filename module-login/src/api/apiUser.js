import { CONSTANT } from '@/env/index.js'
import { requestAuth } from '@/services/auth-request'

const URL = CONSTANT.URL.API
const API_V2 = CONSTANT.URL.API_V2
const AUTH_API = (import.meta.env.VITE_AUTH_API_URL || '/api/fastify/auth').replace(/\/$/, '')

export async function authRequest(path, options = {}) {
  return requestAuth(AUTH_API, path, options)
}

export function ApiUser() {
  // Ejemplo de postLogin en apiUser.js
  async function postLogin({ username, password }) {
    // Aquí puedes usar fetch o axios
    const response = await fetch(URL + '/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    if (!response.ok) {
      throw new Error('Login fallido')
    }
    return await response.json()
  }

  async function postLoginMb({ username, password }) {
    // Aquí puedes usar fetch o axios
    const response = await fetch(API_V2 + '/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    if (!response.ok) {
      throw new Error('Login fallido')
    }
    return await response.json()
  }

  return {
    getLoginModules() {
      return authRequest('/modules')
    },
    postRegisterUser(user) {
      return authRequest('/register', { method: 'POST', body: JSON.stringify(user) })
    },
    postForgotPassword(email) {
      return authRequest('/forgot-password', { method: 'POST', body: JSON.stringify({ email }) })
    },
    postResetPassword(token, password) {
      return authRequest('/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      })
    },
    postLoginAuth(credentials) {
      return authRequest('/login', { method: 'POST', body: JSON.stringify(credentials) })
    },
    getSession(token, module) {
      return authRequest(`/me${module ? `?module=${encodeURIComponent(module)}` : ''}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    },
    getMenu(token) {
      return authRequest('/menu', { headers: { Authorization: `Bearer ${token}` } })
    },
    postLogin,
    postLoginMb,
    async postLoginHv({ username, password }) {
      return authRequest('/login', { method: 'POST', body: JSON.stringify({ username, password }) })
    },
  }
}
