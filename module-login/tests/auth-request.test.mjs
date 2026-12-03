import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { AuthRequestError, requestAuth } from '../src/services/auth-request.js'

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})
const reply = (status, body, headers = {}) => {
  globalThis.fetch = async () =>
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers })
}

test('la respuesta correcta conserva los datos y usa JSON sin cache', async () => {
  const data = { ok: true, token: 'synthetic-token' }
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/auth/login')
    assert.equal(options.cache, 'no-store')
    assert.equal(options.headers.Accept, 'application/json')
    assert.equal(options.method, 'POST')
    return Response.json(data)
  }
  assert.deepEqual(await requestAuth('/auth', '/login', { method: 'POST' }), data)
})

test('conserva los estados 400, 401 y 403 con mensajes comprensibles', async () => {
  for (const status of [400, 401, 403, 404, 408, 422]) {
    reply(status, {})
    await assert.rejects(requestAuth('/auth', '/login'), (error) => {
      assert.ok(error instanceof AuthRequestError)
      assert.equal(error.status, status)
      assert.ok(error.message.length > 20)
      if (status === 401) assert.match(error.message, /contraseña/)
      if (status === 403) assert.match(error.message, /acceso/)
      return true
    })
  }
  reply(403, { ok: false, error: 'No tienes asignado este módulo.' })
  await assert.rejects(requestAuth('/auth', '/login'), /No tienes asignado este módulo/)
})

test('los fallos de servidor y las paginas HTML no se muestran como detalles tecnicos', async () => {
  for (const status of [500, 502, 503, 504]) {
    reply(status, '<html>private upstream details</html>')
    await assert.rejects(requestAuth('/auth', '/login'), (error) => {
      assert.equal(error.status, status)
      assert.match(error.message, /temporalmente/)
      assert.doesNotMatch(error.message, /html|private/)
      return true
    })
  }
})

test('las respuestas vacias, nulas o malformadas no producen TypeError ni autorizan el acceso', async () => {
  for (const body of [
    '',
    '<html>bad gateway</html>',
    'null',
    '[]',
    '{}',
    '{"token":"synthetic"}',
  ]) {
    reply(200, body)
    await assert.rejects(requestAuth('/auth', '/login'), (error) => {
      assert.equal(error.code, 'INVALID_RESPONSE')
      assert.match(error.message, /respuesta inesperada/)
      return true
    })
  }
  reply(200, { ok: false, error: { message: 'unexpected object' } })
  await assert.rejects(requestAuth('/auth', '/login'), AuthRequestError)
})

test('los errores de conexion y tiempo agotado tienen mensajes distintos', async () => {
  for (const [cause, expected] of [
    [new TypeError('Failed to fetch'), 'NETWORK_ERROR'],
    [new DOMException('expired', 'TimeoutError'), 'TIMEOUT'],
    [new DOMException('aborted', 'AbortError'), 'TIMEOUT'],
  ]) {
    globalThis.fetch = async () => {
      throw cause
    }
    await assert.rejects(requestAuth('/auth', '/login'), (error) => {
      assert.equal(error.code, expected)
      assert.equal(error.status, 0)
      assert.doesNotMatch(error.message, /Failed to fetch|expired|aborted/)
      return true
    })
  }
})

test('un limite 429 conserva Retry-After para controlar el reintento', async (context) => {
  context.mock.method(Date, 'now', () => 1800000000000)
  for (const [header, seconds] of [
    ['5', 5],
    [new Date(Date.now() + 30000).toUTCString(), 30],
    ['invalid', 60],
    ['', 60],
  ]) {
    reply(429, { ok: false }, header ? { 'Retry-After': header } : {})
    await assert.rejects(requestAuth('/auth', '/login'), (error) => {
      assert.equal(error.status, 429)
      assert.equal(error.code, 'RATE_LIMITED')
      assert.equal(error.retryAfterSeconds, seconds)
      return true
    })
  }
})

test('un tiempo agotado al recibir el cuerpo tambien se controla', async () => {
  globalThis.fetch = async () => ({
    status: 200,
    ok: true,
    json: async () => {
      throw new DOMException('expired', 'TimeoutError')
    },
  })
  await assert.rejects(requestAuth('/auth', '/login'), (error) => error.code === 'TIMEOUT')
})
