import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { setImmediate as nextTurn } from 'node:timers/promises'
import {
  getSessionToken,
  invalidateSession,
  sessionState,
  startSessionMonitor,
  validateSession,
} from '../src/services/session.js'

const originalFetch = globalThis.fetch
let storage, listeners, timers, intervals, redirects, reloads, calls, stopMonitor
const tokenFor = (claims = {}) =>
  `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, ...claims })).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')}.signature`
const saveToken = (token) => storage.set('conf_hv', JSON.stringify({ token }))
const response = (status = 200, data = { ok: true, user: { id_users: 1 } }) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => data,
})

beforeEach(() => {
  storage = new Map()
  listeners = new Map()
  timers = new Map()
  intervals = new Map()
  redirects = []
  reloads = 0
  calls = []
  globalThis.window = {
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      removeItem: (key) => storage.delete(key),
    },
    location: { replace: (url) => redirects.push(url), reload: () => reloads++ },
    addEventListener: (name, callback) => listeners.set(name, callback),
    removeEventListener: (name) => listeners.delete(name),
    setTimeout: (callback, delay) => { const id = Symbol(); timers.set(id, { callback, delay }); return id },
    clearTimeout: (id) => timers.delete(id),
    setInterval: (callback, delay) => { const id = Symbol(); intervals.set(id, { callback, delay }); return id },
    clearInterval: (id) => intervals.delete(id),
  }
  globalThis.document = {
    visibilityState: 'visible',
    addEventListener: (name, callback) => listeners.set(name, callback),
    removeEventListener: (name) => listeners.delete(name),
  }
  globalThis.fetch = async (...args) => { calls.push(args); return response() }
  invalidateSession()
})

afterEach(() => {
  stopMonitor?.()
  stopMonitor = undefined
  globalThis.fetch = originalFetch
  delete globalThis.window
  delete globalThis.document
})

test('rechaza sesiones ausentes, JSON corrupto, tokens malformados y vencidos sin consultar el servidor', async () => {
  for (const stored of [undefined, '{', 'null', '{}', '{"token":123}', '{"token":" "}',
    JSON.stringify({ token: 'falso' }), JSON.stringify({ token: tokenFor({ exp: 1 }) }),
    JSON.stringify({ token: tokenFor({ exp: '9999999999' }) }),
    JSON.stringify({ token: tokenFor({ nbf: Math.floor(Date.now() / 1000) + 3600 }) })]) {
    if (stored === undefined) storage.delete('conf_hv')
    else storage.set('conf_hv', stored)
    assert.equal(await validateSession(), false)
    assert.equal(sessionState.validated, false)
    assert.equal(storage.has('conf_hv'), false)
  }
  assert.equal(calls.length, 0)
})

test('valida el JWT en /me con Bearer y sin cache; vuelve a consultar en cada navegacion', async () => {
  const token = tokenFor()
  saveToken(token)
  assert.equal(await validateSession(), true)
  assert.equal(sessionState.validated, true)
  assert.equal(calls[0][0], '/api/fastify/auth/me?module=hv')
  assert.equal(calls[0][1].headers.Authorization, `Bearer ${token}`)
  assert.equal(calls[0][1].cache, 'no-store')
  assert.equal(await validateSession(), true)
  assert.equal(calls.length, 2)
})

test('rechaza tokens con firma falsa y cuentas deshabilitadas aunque exp sea futuro', async () => {
  for (const status of [401, 403]) {
    saveToken(tokenFor())
    globalThis.fetch = async () => response(status, { ok: false })
    assert.equal(await validateSession(), false)
    assert.equal(getSessionToken(), null)
    assert.equal(sessionState.error, '')
  }
})

test('un fallo temporal o respuesta inesperada bloquea HV y conserva la sesion para reintentar', async () => {
  const token = tokenFor()
  saveToken(token)
  for (const result of [response(503), response(429), response(200, { ok: false }), response(200, {})]) {
    globalThis.fetch = async () => result
    assert.equal(await validateSession(), false)
    assert.equal(sessionState.validated, false)
    assert.ok(sessionState.error)
    assert.equal(getSessionToken(), token)
  }
  globalThis.fetch = async () => { throw new TypeError('offline') }
  assert.equal(await validateSession(), false)
  assert.equal(getSessionToken(), token)
  globalThis.fetch = async () => response()
  assert.equal(await validateSession(), true)
  assert.equal(sessionState.error, '')
})

test('comparte solo las validaciones simultaneas del mismo token', async () => {
  saveToken(tokenFor())
  let resolveRequest
  globalThis.fetch = () => new Promise((resolve) => { calls.push(1); resolveRequest = resolve })
  const first = validateSession()
  const second = validateSession()
  assert.equal(first, second)
  assert.equal(sessionState.validated, false)
  resolveRequest(response())
  assert.equal(await first, true)
  assert.equal(calls.length, 1)
})

test('una validacion pendiente no restaura una sesion eliminada en otra pestaña', async () => {
  saveToken(tokenFor())
  let resolveRequest
  globalThis.fetch = () => new Promise((resolve) => { resolveRequest = resolve })
  const pending = validateSession()
  storage.delete('conf_hv')
  resolveRequest(response())
  assert.equal(await pending, false)
  assert.equal(sessionState.validated, false)
})

test('cierra y redirige al login al vencer sin esperar otra navegacion', async (context) => {
  let now = 1800000000000
  context.mock.method(Date, 'now', () => now)
  saveToken(tokenFor({ exp: now / 1000 + 30 }))
  stopMonitor = startSessionMonitor()
  await nextTurn()
  assert.equal(sessionState.validated, true)
  const timer = [...timers.values()][0]
  assert.equal(timer.delay, 30000)
  now += 30000
  await timer.callback()
  assert.equal(sessionState.validated, false)
  assert.equal(getSessionToken(), null)
  assert.deepEqual(redirects, ['/web/login/?module=hv'])
})

test('detecta el cierre de sesion y cambio de cuenta entre pestañas y limpia los listeners', async () => {
  saveToken(tokenFor())
  stopMonitor = startSessionMonitor()
  await nextTurn()
  storage.delete('conf_hv')
  listeners.get('storage')({ key: 'conf_hv' })
  await nextTurn()
  assert.equal(sessionState.validated, false)
  assert.deepEqual(redirects, ['/web/login/?module=hv'])
  saveToken(tokenFor({ sub: '2' }))
  listeners.get('storage')({ key: 'conf_hv' })
  assert.equal(reloads, 1)
  stopMonitor()
  stopMonitor = undefined
  assert.equal(listeners.size, 0)
  assert.equal(intervals.size, 0)
  assert.equal(timers.size, 0)
})

test('revalida al recuperar foco, volver a la pestaña y cada minuto', async () => {
  saveToken(tokenFor())
  stopMonitor = startSessionMonitor()
  await nextTurn()
  await listeners.get('focus')()
  listeners.get('visibilitychange')()
  await nextTurn()
  const interval = [...intervals.values()][0]
  assert.equal(interval.delay, 60000)
  interval.callback()
  await nextTurn()
  assert.equal(calls.length, 4)
})
