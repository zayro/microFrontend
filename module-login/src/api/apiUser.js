import { CONSTANT } from '@/env/index.js'

const URL = CONSTANT.URL.API
const API_V2 = CONSTANT.URL.API_V2
const AUTH_API = (import.meta.env.VITE_AUTH_API_URL || '/api/fastify/auth').replace(/\/$/, '')

async function authRequest(path, options = {}) {
  const response = await fetch(`${AUTH_API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  }).catch(() => {
    throw new Error(
      'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo nuevamente.',
    )
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok || data.ok === false) {
    const fallback =
      response.status === 404
        ? 'El servicio solicitado no está disponible. Contacta al administrador.'
        : response.status === 429
          ? 'Demasiados intentos. Intenta nuevamente en un minuto.'
          : 'No se pudo procesar la solicitud. Inténtalo nuevamente.'
    throw new Error(
      typeof data.error === 'string' && data.error !== 'Not Found' ? data.error : fallback,
    )
  }
  if (data.ok !== true) throw new Error('Respuesta no válida del servicio de autenticación')
  return data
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
    getSession(token) {
      return authRequest('/me', { headers: { Authorization: `Bearer ${token}` } })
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
