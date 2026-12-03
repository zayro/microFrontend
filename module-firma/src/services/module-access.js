const AUTH_API = (import.meta.env?.VITE_AUTH_API_URL || '/api/fastify/auth').replace(/\/$/, '')
let pending

export function getFirmaToken() {
  try {
    const token = JSON.parse(localStorage.getItem('conf') || '{}')?.token
    return typeof token === 'string' && token.trim() ? token : null
  } catch {
    return null
  }
}

function endSession() {
  localStorage.removeItem('conf')
  window.location.replace('/web/login/?module=firma')
}

async function verify(token) {
  if (!token) {
    endSession()
    return false
  }
  const response = await globalThis.fetch(`${AUTH_API}/me?module=firma`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  })
  if (getFirmaToken() !== token) return verifyFirmaAccess()
  if (response.status === 401 || response.status === 403) {
    endSession()
    return false
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || data?.ok !== true)
    throw new Error('No se pudo verificar el acceso a Firma Electrónica.')
  return true
}

export function verifyFirmaAccess() {
  const token = getFirmaToken()
  if (pending?.token === token) return pending.promise
  const validation = { token }
  validation.promise = verify(token).finally(() => {
    if (pending === validation) pending = null
  })
  pending = validation
  return validation.promise
}

export async function authorizedFetch(input, options) {
  if (!(await verifyFirmaAccess())) throw new Error('No tienes acceso a Firma Electrónica.')
  return globalThis.fetch(input, options)
}

export function startAccessMonitor() {
  const check = () => {
    if (document.visibilityState === 'visible') void verifyFirmaAccess().catch(() => {})
  }
  const onStorage = (event) => {
    if (event.key === 'conf' || event.key === null) window.location.reload()
  }
  window.addEventListener('focus', check)
  window.addEventListener('storage', onStorage)
  const interval = window.setInterval(check, 60000)
  return () => {
    window.removeEventListener('focus', check)
    window.removeEventListener('storage', onStorage)
    window.clearInterval(interval)
  }
}
