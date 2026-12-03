import axios from 'axios'
import { CONSTANT } from '@/env/index.js'
import { getSessionToken, invalidateSession, redirectToLogin, validateSession } from './session'

const URL = CONSTANT.URL.TARGET

function createClient(options) {
  const client = axios.create({ baseURL: URL, ...options })
  client.interceptors.request.use(async (config) => {
    if (!(await validateSession())) {
      if (!getSessionToken()) redirectToLogin()
      throw new axios.CanceledError('No hay una sesión válida para acceder a HV.')
    }
    config.headers.Authorization = `Bearer ${getSessionToken()}`
    return config
  })
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401 &&
          error.config?.headers?.Authorization === `Bearer ${getSessionToken()}`) {
        invalidateSession()
        redirectToLogin()
      }
      return Promise.reject(error)
    },
  )
  return client
}

const http = (baseURL = URL) => createClient({
  baseURL,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  responseType: 'json',
})

// Axios determina automaticamente el boundary de FormData.
const httpFormData = createClient({ responseType: 'json' })
const httpDownload = createClient({ responseType: 'blob', timeout: 30000 })

export { http, httpFormData, httpDownload, axios }
