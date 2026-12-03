export class AuthRequestError extends Error {
  constructor(message, { status = 0, code = 'REQUEST_FAILED', retryAfterSeconds = 0 } = {}) {
    super(message)
    this.name = 'AuthRequestError'
    this.status = status
    this.code = code
    this.retryAfterSeconds = retryAfterSeconds
  }
}

function retryAfter(response) {
  const value = response.headers?.get('retry-after')
  if (!value) return 60
  const seconds = /^\d+$/.test(value)
    ? Number(value)
    : Math.ceil((Date.parse(value) - Date.now()) / 1000)
  return Number.isFinite(seconds) ? Math.max(1, Math.min(seconds, 3600)) : 60
}

function serverMessage(data) {
  const message = typeof data?.error === 'string' ? data.error.trim() : ''
  return message &&
    message.length <= 400 &&
    !/[<>]|\bat\s+\S+\s*\(/.test(message) &&
    !['Not Found', 'Unauthorized', 'Forbidden', 'Internal Server Error'].includes(message)
    ? message
    : null
}

export async function requestAuth(baseUrl, path, options = {}) {
  let response
  try {
    response = await globalThis.fetch(`${baseUrl}${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...options.headers,
      },
    })
  } catch (error) {
    const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError'
    throw new AuthRequestError(
      timeout
        ? 'El servidor tardó demasiado en responder. Intenta nuevamente.'
        : 'No se pudo conectar con el servidor. Revisa tu conexión e intenta nuevamente.',
      { code: timeout ? 'TIMEOUT' : 'NETWORK_ERROR' },
    )
  }
  let data
  try {
    data = await response.json()
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new AuthRequestError('El servidor tardó demasiado en responder. Intenta nuevamente.', {
        status: response.status,
        code: 'TIMEOUT',
      })
    }
  }
  const status = response.status
  const isLogin = path.split('?')[0] === '/login'
  const messages = {
    400: 'Revisa los datos ingresados e intenta nuevamente.',
    401: isLogin
      ? 'Usuario o contraseña incorrectos, o cuenta no habilitada.'
      : 'Tu sesión no es válida o ha vencido. Inicia sesión nuevamente.',
    403: 'No tienes acceso al módulo seleccionado. Solicita la asignación a un administrador.',
    404: 'El servicio solicitado no está disponible. Intenta nuevamente más tarde.',
    408: 'El servidor tardó demasiado en responder. Intenta nuevamente.',
    422: 'Revisa los datos ingresados e intenta nuevamente.',
    429: 'Demasiados intentos. Espera antes de intentar nuevamente.',
  }
  if (!response.ok || data?.ok === false) {
    const message =
      status >= 500
        ? 'El servicio no está disponible temporalmente. Intenta nuevamente en unos momentos.'
        : serverMessage(data) ||
          messages[status] ||
          'No se pudo procesar la solicitud. Intenta nuevamente.'
    throw new AuthRequestError(message, {
      status,
      code: status === 429 ? 'RATE_LIMITED' : 'HTTP_ERROR',
      retryAfterSeconds: status === 429 ? retryAfter(response) : 0,
    })
  }
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.ok !== true) {
    throw new AuthRequestError(
      'Se recibió una respuesta inesperada del servidor. Intenta nuevamente.',
      { status, code: 'INVALID_RESPONSE' },
    )
  }
  return data
}
