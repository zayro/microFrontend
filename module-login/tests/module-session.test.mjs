import assert from 'node:assert/strict'
import { beforeEach, afterEach, test } from 'node:test'
import { clearModuleSessions, openModule } from '../src/services/module-session.js'

let storage, assigned
const profile = {
  modules: [{ code: 'hv' }, { code: 'admin' }, { code: 'firma' }],
  token: 'synthetic-token',
  user: { id_users: 10, username: 'tester', email: 'test@example.invalid' },
  conf: { permissions: ['admin'] },
}
beforeEach(() => {
  storage = new Map()
  assigned = null
  globalThis.localStorage = {
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  }
  globalThis.sessionStorage = { removeItem() {} }
  globalThis.window = {
    location: {
      assign: (path) => {
        assigned = path
      },
    },
  }
})
afterEach(() => {
  delete globalThis.localStorage
  delete globalThis.sessionStorage
  delete globalThis.window
})

test('Administracion transfiere la sesion a welcome con una clave independiente', () => {
  openModule('admin', profile, 'tester')
  assert.equal(assigned, '/web/login/welcome?module=admin')
  assert.equal(JSON.parse(storage.get('conf_admin')).token, profile.token)
  assert.equal(storage.has('conf_hv'), false)
  assert.equal(storage.has('conf'), false)
})

test('una cuenta sin permiso admin no accede ni guarda una sesion administrativa', () => {
  assert.throws(
    () => openModule('admin', { ...profile, conf: { permissions: ['user:read'] } }, 'tester'),
    /permiso/,
  )
  assert.equal(assigned, null)
  assert.equal(storage.has('conf_admin'), false)
})

test('HV y firma conservan sus destinos y almacenamiento', () => {
  openModule('hv', profile, 'tester')
  assert.equal(assigned, '/web/frontHv/')
  assert.equal(JSON.parse(storage.get('conf_hv')).token, profile.token)
  openModule('firma', profile, 'tester')
  assert.equal(assigned, '/web/frontfirma/')
  assert.equal(JSON.parse(storage.get('conf')).token, profile.token)
})

test('un token existente no permite abrir un modulo que no esta asignado', () => {
  for (const module of ['hv', 'firma', 'admin']) {
    assert.throws(() => openModule(module, { ...profile, modules: [] }, 'tester'), /asignación/)
    assert.equal(assigned, null)
    assert.equal(storage.size, 0)
  }
})

test('cerrar sesion elimina tambien el acceso administrativo', () => {
  for (const module of ['hv', 'firma', 'admin']) openModule(module, profile, 'tester')
  storage.set('accessToken', 'legacy')
  clearModuleSessions()
  assert.equal(storage.size, 0)
})

test('las respuestas de sesion incompletas no se guardan ni redirigen', () => {
  for (const response of [
    null,
    {},
    { ...profile, token: ' ' },
    { ...profile, modules: {} },
    { ...profile, modules: null },
    { ...profile, user: null },
    { ...profile, user: {} },
    { ...profile, user: { ...profile.user, id_users: true } },
  ]) {
    assert.throws(
      () => openModule('hv', response, 'tester'),
      (error) => error.code === 'INVALID_RESPONSE',
    )
    assert.equal(storage.size, 0)
    assert.equal(assigned, null)
  }
})

test('un navegador que bloquea el almacenamiento devuelve un error controlado', () => {
  globalThis.localStorage.setItem = () => {
    throw new DOMException('blocked', 'SecurityError')
  }
  assert.throws(
    () => openModule('hv', profile, 'tester'),
    (error) => error.code === 'STORAGE_ERROR',
  )
  assert.equal(assigned, null)
})

test('un fallo de navegacion no deja una sesion parcialmente transferida', () => {
  globalThis.window.location.assign = () => {
    throw new Error('blocked navigation')
  }
  assert.throws(
    () => openModule('hv', profile, 'tester'),
    (error) => error.code === 'NAVIGATION_ERROR',
  )
  assert.equal(storage.size, 0)
})
