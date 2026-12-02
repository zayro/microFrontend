import axios from 'axios'
import { CONSTANT } from '@/env/index.js'

const URL = CONSTANT.URL.TARGET

function getToken() {
  try {
    return JSON.parse(window.localStorage.getItem('conf_hv') || '{}').token
  } catch {
    return null
  }
}

function createClient(options) {
  const client = axios.create({ baseURL: URL, ...options })
  client.interceptors.request.use((config) => {
    const token = getToken()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        window.localStorage.removeItem('conf_hv')
        window.location.replace('/web/login/?module=hv')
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
