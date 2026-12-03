import { AuthRequestError } from './auth-request.js'
import { clearModuleSessions, moduleDestinations, readModuleSession } from './module-session.js'

function issuedAt(token) {
  try {
    // Solo ordena sesiones anteriores. La validez siempre la decide /me.
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return Number.isFinite(payload.iat) ? payload.iat * 1000 : 0
  } catch {
    return 0
  }
}

export function storedLoginSession(preferredModule) {
  const candidates = []
  let hadSession = false
  try {
    for (const module of Object.keys(moduleDestinations)) {
      const record = readModuleSession(module)
      if (!record || record.token === null || record.token === undefined || record.token === '')
        continue
      hadSession = true
      if (typeof record.token !== 'string' || !record.token.trim()) continue
      candidates.push({
        module,
        token: record.token.trim(),
        lastUsedAt:
          Number.isFinite(record.lastUsedAt) && record.lastUsedAt > 0
            ? record.lastUsedAt
            : issuedAt(record.token),
      })
    }
  } catch {
    throw new AuthRequestError(
      'No se pudo consultar la sesión guardada. Revisa los permisos de almacenamiento del navegador.',
      { code: 'STORAGE_ERROR' },
    )
  }
  candidates.sort(
    (a, b) =>
      b.lastUsedAt - a.lastUsedAt ||
      Number(b.module === preferredModule) - Number(a.module === preferredModule),
  )
  return { candidate: candidates[0] ?? null, hadSession }
}

export async function restoreLoginSession(verifySession, preferredModule) {
  const { candidate, hadSession } = storedLoginSession(preferredModule)
  if (!candidate) {
    if (hadSession) clearModuleSessions()
    return null
  }
  try {
    const profile = await verifySession(candidate.token)
    if (storedLoginSession(preferredModule).candidate?.token !== candidate.token)
      return restoreLoginSession(verifySession, preferredModule)
    const userId = profile?.user?.id_users
    const validId =
      (typeof userId === 'number' || (typeof userId === 'string' && /^\d+$/.test(userId))) &&
      Number.isSafeInteger(Number(userId)) &&
      Number(userId) > 0
    if (
      profile?.ok !== true ||
      !Array.isArray(profile.modules) ||
      !profile.user ||
      !validId ||
      typeof profile.user.username !== 'string' ||
      !profile.user.username.trim()
    ) {
      throw new AuthRequestError(
        'No se pudo verificar la respuesta de la sesión. Intenta nuevamente.',
        { code: 'INVALID_RESPONSE' },
      )
    }
    return { token: candidate.token, profile }
  } catch (error) {
    if (storedLoginSession(preferredModule).candidate?.token !== candidate.token)
      return restoreLoginSession(verifySession, preferredModule)
    if (error.status === 401 || error.status === 403) {
      clearModuleSessions()
      return null
    }
    throw error
  }
}
