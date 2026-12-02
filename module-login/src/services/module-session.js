export const moduleDestinations = {
  hv: { path: '/web/frontHv/', storageKey: 'conf_hv' },
  firma: { path: '/web/frontfirma/', storageKey: 'conf' },
}

export function openModule(module, response, username) {
  const destination = moduleDestinations[module]
  const data = response?.data ?? response
  const token = data?.token ?? data?.access_token

  if (!destination || typeof token !== 'string' || !token.trim()) {
    throw new Error('No se recibió una sesión válida. Intenta ingresar nuevamente.')
  }

  const user = data.user?.value ?? data.user ?? data.usuario ?? data.result?.[0] ?? data
  // Algunas cuentas usan el documento como username. No convertir nombres de
  // usuario ni id_users en documentos: HV permitira ingresarlo si falta.
  const documentUsername = String(user.username ?? username ?? '')
  const identificacion = user.identificacion ?? user.nroidentificacion ??
    (/^\d{1,100}$/.test(documentUsername) ? documentUsername : undefined)
  localStorage.setItem(destination.storageKey, JSON.stringify({
    conf: data.conf ?? {},
    roles: data.roles ?? [],
    token,
    user: { value: {
      id_users: user.id_users,
      username: user.username ?? user.nroidentificacion ?? username,
      identificacion,
      email: user.email,
      nombrecompleto: user.nombrecompleto ?? user.username ?? username,
      idlpempleado: user.idlpempleado,
    } },
  }))
  window.location.assign(destination.path)
}
