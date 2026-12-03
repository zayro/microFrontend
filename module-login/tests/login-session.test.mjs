import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { restoreLoginSession, storedLoginSession } from '../src/services/login-session.js'
import { openModule } from '../src/services/module-session.js'

let storage
const profile = {
  ok: true,
  user: { id_users: 10, username: 'tester', nombrecompleto: 'Synthetic User' },
  modules: [{ code: 'hv', name: 'Hoja de Vida' }],
  conf: { permissions: [] },
}
const save = (key, token, lastUsedAt = 0) => storage.set(key, JSON.stringify({ token, lastUsedAt }))
beforeEach(() => {
  storage = new Map()
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  }
  globalThis.sessionStorage = { removeItem() {} }
  globalThis.window = { location: { assign() {} } }
})
afterEach(() => {
  delete globalThis.localStorage
  delete globalThis.sessionStorage
  delete globalThis.window
})

test('sin token no consulta el servidor ni considera autenticado un registro de preferencias', async () => {
  storage.set('conf', JSON.stringify({ conf: {}, user: {}, token: '' }))
  assert.equal(storedLoginSession().hadSession, false)
  const result = await restoreLoginSession(() => assert.fail('No debe consultar /me sin token'))
  assert.equal(result, null)
})

test('reconoce las sesiones de HV, Administracion y Firma y exige validarlas en /me', async () => {
  for (const key of ['conf_hv', 'conf_admin', 'conf']) {
    storage.clear()
    save(key, `token-${key}`)
    let verified = false
    const result = await restoreLoginSession(async (token) => {
      assert.equal(token, `token-${key}`)
      verified = true
      return profile
    })
    assert.equal(verified, true)
    assert.equal(result.profile, profile)
    assert.equal(result.token, `token-${key}`)
  }
})

test('recupera la sesion mas reciente sin mezclar modulos de usuarios diferentes', async () => {
  save('conf_hv', 'older', 100)
  save('conf_admin', 'newer', 200)
  const result = await restoreLoginSession(async (token) => {
    assert.equal(token, 'newer')
    return profile
  }, 'hv')
  assert.deepEqual(result.profile.modules, [{ code: 'hv', name: 'Hoja de Vida' }])
  assert.equal(result.token, 'newer')
})

test('las sesiones anteriores sin fecha se ordenan por emision; el contenido del JWT no autoriza', async () => {
  const token = (iat) =>
    `header.${btoa(JSON.stringify({ iat, modules: ['admin'] })).replace(/=/g, '')}.signature`
  save('conf_hv', token(100))
  save('conf', token(200))
  assert.equal(storedLoginSession().candidate.module, 'firma')
  await assert.rejects(
    restoreLoginSession(async () => {
      throw new Error('server unavailable')
    }),
    /server unavailable/,
  )
})

test('un token vencido o rechazado limpia las sesiones y conserva las preferencias del tema', async () => {
  save('conf_hv', 'expired', 200)
  save('conf_admin', 'older', 100)
  storage.set('login-appearance', 'user-theme')
  const result = await restoreLoginSession(async () => {
    throw Object.assign(new Error('expired'), { status: 401 })
  })
  assert.equal(result, null)
  assert.equal(storage.has('conf_hv'), false)
  assert.equal(storage.has('conf_admin'), false)
  assert.equal(storage.get('login-appearance'), 'user-theme')
})

test('un fallo temporal bloquea la seleccion sin borrar un token potencialmente valido', async () => {
  save('conf_hv', 'potentially-valid')
  await assert.rejects(
    restoreLoginSession(async () => {
      throw Object.assign(new Error('offline'), { status: 503 })
    }),
    /offline/,
  )
  assert.equal(storedLoginSession().candidate.token, 'potentially-valid')
})

test('una respuesta incompleta del servidor no se convierte en una sesion autenticada', async () => {
  save('conf_hv', 'stored-token')
  for (const invalid of [
    null,
    {},
    { ...profile, modules: null },
    { ...profile, user: { id_users: true, username: 'tester' } },
  ]) {
    await assert.rejects(
      restoreLoginSession(async () => invalid),
      (error) => error.code === 'INVALID_RESPONSE',
    )
  }
})

test('si otra pestaña cierra o cambia la sesion no se restaura el token anterior', async () => {
  save('conf_hv', 'old', 100)
  const result = await restoreLoginSession(async (token) => {
    if (token === 'old') {
      storage.clear()
      save('conf', 'new', 200)
    }
    return profile
  })
  assert.equal(result.token, 'new')
  const removed = await restoreLoginSession(async () => {
    storage.clear()
    return profile
  })
  assert.equal(removed, null)
})

test('los registros corruptos se eliminan sin llamar a /me con datos invalidos', async () => {
  storage.set('conf_hv', '{bad json')
  assert.equal(storedLoginSession().hadSession, true)
  assert.equal(await restoreLoginSession(() => assert.fail('No debe consultar el servidor')), null)
  assert.equal(storage.has('conf_hv'), false)
})

test('al reabrir HV conserva el documento del mismo usuario y actualiza la ultima actividad', () => {
  storage.set(
    'conf_hv',
    JSON.stringify({
      token: 'stored-token',
      user: { value: { id_users: 10, identificacion: '123456' } },
    }),
  )
  openModule('hv', { ...profile, token: 'stored-token' }, 'tester')
  const saved = JSON.parse(storage.get('conf_hv'))
  assert.equal(saved.user.value.identificacion, '123456')
  assert.ok(saved.lastUsedAt > 0)
  openModule(
    'hv',
    { ...profile, user: { id_users: 20, username: 'another-user' }, token: 'another-token' },
    'another-user',
  )
  assert.equal(JSON.parse(storage.get('conf_hv')).user.value.identificacion, undefined)
})
