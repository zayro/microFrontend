import assert from 'node:assert/strict'
import { beforeEach, afterEach, test } from 'node:test'
import { authorizedFetch, verifyFirmaAccess } from '../src/services/module-access.js'

const originalFetch = globalThis.fetch
let token, redirects, calls
beforeEach(() => {
  token = 'synthetic-token'
  redirects = []
  calls = []
  globalThis.localStorage = {
    getItem: () => JSON.stringify({ token }),
    removeItem: () => {
      token = null
    },
  }
  globalThis.window = { location: { replace: (path) => redirects.push(path) } }
  globalThis.fetch = async (input, options) => {
    calls.push([input, options])
    return { ok: true, status: 200, json: async () => ({ ok: true }) }
  }
})
afterEach(() => {
  globalThis.fetch = originalFetch
  delete globalThis.localStorage
  delete globalThis.window
})

test('Firma consulta la asignacion vigente antes de permitir el acceso', async () => {
  assert.equal(await verifyFirmaAccess(), true)
  assert.equal(calls[0][0], '/api/fastify/auth/me?module=firma')
  assert.equal(calls[0][1].headers.Authorization, 'Bearer synthetic-token')
  assert.equal(await verifyFirmaAccess(), true)
  assert.equal(calls.length, 2)
})

test('una asignacion revocada bloquea las peticiones y redirige al login', async () => {
  globalThis.fetch = async (input) => {
    calls.push(input)
    return { status: 403 }
  }
  await assert.rejects(authorizedFetch('/documentos', { method: 'POST' }), /acceso/)
  assert.deepEqual(calls, ['/api/fastify/auth/me?module=firma'])
  assert.equal(token, null)
  assert.deepEqual(redirects, ['/web/login/?module=firma'])
})

test('los fallos de conexion bloquean las peticiones sin eliminar la sesion', async () => {
  globalThis.fetch = async () => {
    throw new Error('offline')
  }
  await assert.rejects(authorizedFetch('/documentos'), /offline/)
  assert.equal(token, 'synthetic-token')
  assert.equal(redirects.length, 0)
})

test('las peticiones autorizadas conservan el destino y las opciones originales', async () => {
  const options = { method: 'POST', body: 'synthetic-body' }
  await authorizedFetch('/documentos', options)
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[1], ['/documentos', options])
})
