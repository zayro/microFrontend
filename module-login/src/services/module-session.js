import { AuthRequestError } from './auth-request.js'

export const moduleDestinations = {
  hv: { path: '/web/frontHv/', storageKey: 'conf_hv' },
  admin: { path: '/web/login/welcome?module=admin', storageKey: 'conf_admin' },
  firma: { path: '/web/frontfirma/', storageKey: 'conf' },
}

export function readModuleSession(module) {
  const key = moduleDestinations[module]?.storageKey
  if (!key) return null
  const raw = localStorage.getItem?.(key)
  if (!raw) return null
  try {
    const record = JSON.parse(raw)
    return record && typeof record === 'object' && !Array.isArray(record)
      ? record
      : { token: false }
  } catch {
    return { token: false }
  }
}

export function clearModuleSessions() {
  for (const { storageKey } of Object.values(moduleDestinations)) {
    localStorage.removeItem(storageKey)
  }

  localStorage.removeItem('accessToken')
  sessionStorage.removeItem('author')
}

export function openModule(module, response, username) {
  const destination = moduleDestinations[module]
  const data = response?.data ?? response
  const token = data?.token ?? data?.access_token

  if (
    !destination ||
    data?.ok === false ||
    typeof token !== 'string' ||
    !token.trim() ||
    !Array.isArray(data?.modules)
  ) {
    throw new AuthRequestError('No se recibió una sesión válida. Intenta ingresar nuevamente.', {
      code: 'INVALID_RESPONSE',
    })
  }

  if (
    module === 'admin' &&
    (!Array.isArray(data.conf?.permissions) || !data.conf.permissions.includes('admin'))
  ) {
    throw new AuthRequestError('Tu cuenta no tiene permiso para ingresar a Administración.', {
      status: 403,
      code: 'MODULE_FORBIDDEN',
    })
  }

  if (!data.modules.some((entry) => entry?.code === module)) {
    throw new AuthRequestError(
      'No tienes acceso al módulo seleccionado. Solicita la asignación a un administrador.',
      { status: 403, code: 'MODULE_FORBIDDEN' },
    )
  }

  const user = data.user?.value ?? data.user ?? data.usuario ?? data.result?.[0]
  const userId = user?.id_users
  const validId =
    (typeof userId === 'number' || (typeof userId === 'string' && /^\d+$/.test(userId))) &&
    Number.isSafeInteger(Number(userId)) &&
    Number(userId) > 0
  if (
    !user ||
    typeof user !== 'object' ||
    Array.isArray(user) ||
    !validId ||
    typeof user.username !== 'string' ||
    !user.username.trim()
  ) {
    throw new AuthRequestError(
      'La respuesta del servidor no contiene un usuario válido. Intenta ingresar nuevamente.',
      { code: 'INVALID_RESPONSE' },
    )
  }
  // Algunas cuentas usan el documento como username. No convertir nombres de
  // usuario ni id_users en documentos: HV permitira ingresarlo si falta.
  const documentUsername = String(user.username ?? username ?? '')
  let previousUser
  try {
    previousUser = readModuleSession(module)?.user?.value
  } catch {
    /* Se informa un fallo de almacenamiento al guardar. */
  }
  const sameUser = String(previousUser?.id_users) === String(user.id_users)
  const identificacion =
    user.identificacion ??
    user.nroidentificacion ??
    (sameUser ? previousUser?.identificacion : undefined) ??
    (/^\d{1,100}$/.test(documentUsername) ? documentUsername : undefined)
  try {
    localStorage.setItem(
      destination.storageKey,
      JSON.stringify({
        conf: data.conf ?? {},
        roles: data.roles ?? [],
        modules: data.modules,
        token: token.trim(),
        lastUsedAt: Date.now(),
        user: {
          value: {
            id_users: user.id_users,
            username: user.username ?? user.nroidentificacion ?? username,
            identificacion,
            email: user.email,
            nombrecompleto: user.nombrecompleto ?? user.username ?? username,
            idlpempleado: user.idlpempleado,
          },
        },
      }),
    )
  } catch {
    throw new AuthRequestError(
      'No se pudo guardar la sesión en este navegador. Habilita el almacenamiento e intenta nuevamente.',
      { code: 'STORAGE_ERROR' },
    )
  }
  try {
    window.location.assign(destination.path)
  } catch {
    try {
      localStorage.removeItem(destination.storageKey)
    } catch {
      /* Conserva el error de navegación. */
    }
    throw new AuthRequestError(
      'La sesión se validó, pero no se pudo abrir el módulo. Intenta nuevamente.',
      { code: 'NAVIGATION_ERROR' },
    )
  }
}
