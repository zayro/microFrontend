import { authRequest } from './apiUser'
import { endAdminSession, getAdminToken } from '@/services/admin-session'

async function request(path, options = {}) {
  const token = getAdminToken()
  if (!token) {
    endAdminSession()
    throw new Error('Inicia sesión para administrar usuarios.')
  }
  try {
    return await authRequest(`/admin${path}`, {
      ...options,
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch (error) {
    if (error.status === 401) endAdminSession()
    throw error
  }
}

export const authAdminApi = {
  list(resource, q, offset = 0) {
    return request(`/${resource}?${new URLSearchParams({ q, offset, limit: 20 })}`)
  },
  options: () => request('/options'),
  modules: () => request('/modules'),
  updateModule: (id, values) => request(`/modules/${id}`, { method: 'PUT', body: JSON.stringify(values) }),
  userModules: (id) => request(`/users/${id}/modules`),
  assignModules: (id, moduleIds) => request(`/users/${id}/modules`, { method: 'PUT', body: JSON.stringify({ moduleIds }) }),
  users: (q = '') => request(`/users?${new URLSearchParams({ q })}`),
  save(resource, keys, values) {
    const suffix = keys ? `/${keys.map(encodeURIComponent).join('/')}` : ''
    return request(`/${resource}${suffix}`, {
      method: keys ? 'PUT' : 'POST',
      body: JSON.stringify(values),
    })
  },
}
