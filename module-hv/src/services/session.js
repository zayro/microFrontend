import { reactive } from 'vue'

const STORAGE_KEY = 'conf_hv'
const LOGIN_URL = '/web/login/?module=hv'
const AUTH_API = (import.meta.env?.VITE_AUTH_API_URL || '/api/fastify/auth').replace(/\/$/, '')

export const sessionState = reactive({ validated: false, error: '' })

let pendingValidation
let scheduleExpiration = () => {}

export function getSessionToken() {
  try {
    const token = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}')?.token
    return typeof token === 'string' && token.trim() ? token : null
  } catch {
    return null
  }
}

function expiresAt(token) {
  try {
    const parts = token.split('.')
    if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))) return 0
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
    if (!Number.isFinite(payload.exp) || payload.exp <= 0) return 0
    if (payload.nbf !== undefined && (!Number.isFinite(payload.nbf) || payload.nbf * 1000 > Date.now())) return 0
    return payload.exp * 1000
  } catch {
    return 0
  }
}

export function invalidateSession() {
  sessionState.validated = false
  sessionState.error = ''
  window.localStorage.removeItem(STORAGE_KEY)
}

export function redirectToLogin() {
  window.location.replace(LOGIN_URL)
}

async function verifySession(token) {
  try {
    // Solo el servidor puede verificar la firma del JWT y si la cuenta sigue habilitada.
    const response = await fetch(`${AUTH_API}/me?module=hv`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    })
    const data = await response.json().catch(() => null)
    if (getSessionToken() !== token) return validateSession()
    if (response.status === 401 || response.status === 403) {
      invalidateSession()
      return false
    }
    if (!response.ok || data?.ok !== true || !data.user) throw new Error('Session unavailable')
    if (expiresAt(token) <= Date.now()) {
      invalidateSession()
      return false
    }
    sessionState.validated = true
    sessionState.error = ''
    scheduleExpiration()
    return true
  } catch {
    if (getSessionToken() !== token) return validateSession()
    // Un fallo temporal bloquea el acceso sin borrar una sesion potencialmente valida.
    sessionState.validated = false
    sessionState.error = 'No se pudo verificar tu sesión. Revisa tu conexión e intenta nuevamente.'
    return false
  }
}

export function validateSession() {
  const token = getSessionToken()
  if (!token || expiresAt(token) <= Date.now()) {
    invalidateSession()
    return Promise.resolve(false)
  }
  if (pendingValidation?.token === token) return pendingValidation.promise
  const validation = { token }
  validation.promise = verifySession(token).finally(() => {
    if (pendingValidation === validation) pendingValidation = undefined
  })
  pendingValidation = validation
  return validation.promise
}

export function startSessionMonitor() {
  let expirationTimer
  const check = async () => {
    const valid = await validateSession()
    if (!valid && !sessionState.error) redirectToLogin()
  }
  const armExpiration = () => {
    window.clearTimeout(expirationTimer)
    const remaining = expiresAt(getSessionToken()) - Date.now()
    expirationTimer = window.setTimeout(check, Math.max(0, Math.min(remaining, 2147483647)))
  }
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      sessionState.validated = false
      // Otra cuenta debe volver a hidratar su perfil antes de mostrar el formulario.
      if (getSessionToken()) window.location.reload()
      else void check()
    }
  }
  const onVisible = () => {
    if (document.visibilityState === 'visible') void check()
  }

  scheduleExpiration = armExpiration
  window.addEventListener('storage', onStorage)
  window.addEventListener('focus', check)
  window.addEventListener('pageshow', check)
  document.addEventListener('visibilitychange', onVisible)
  const interval = window.setInterval(onVisible, 60000)
  void check()

  return () => {
    scheduleExpiration = () => {}
    window.clearTimeout(expirationTimer)
    window.clearInterval(interval)
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('focus', check)
    window.removeEventListener('pageshow', check)
    document.removeEventListener('visibilitychange', onVisible)
  }
}
