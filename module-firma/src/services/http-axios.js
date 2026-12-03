import axios from 'axios'
import { CONSTANT } from '@/env/index.js'
import { getFirmaToken, verifyFirmaAccess } from './module-access'

const URL = CONSTANT.URL.API

const TOKEN = getFirmaToken()

const http = axios.create({
  baseURL: URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    Authorization: `Bearer ${TOKEN}`
  },
  responseType: 'json', // defecto
  responseEncoding: 'utf8', // defecto
  withCredentials: false
})

const data = new FormData()

const httpFormData = axios.create({
  baseURL: URL,
  headers: {
    'Content-Type': `multipart/form-data; boundary=${data._boundary}`,
    Authorization: `Bearer ${TOKEN}`
  },
  responseType: 'json' // defecto
})

const httpDownload = axios.create({
  baseURL: URL,
  headers: {
    'Content-Type': 'multipart/form-data;',
    Authorization: `Bearer ${TOKEN}`
  },
  responseType: 'blob',
  timeout: 30000
})

for (const client of [http, httpFormData, httpDownload]) {
  client.interceptors.request.use(async (config) => {
    if (!(await verifyFirmaAccess())) throw new axios.CanceledError('No tienes acceso a Firma Electrónica.')
    config.headers.Authorization = `Bearer ${getFirmaToken()}`
    return config
  })
}

http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.code === 'ERR_NETWORK') {
      console.log('connection problems..')
    } else if (err.code === 'ERR_CANCELED') {
      console.log('connection canceled..')
    }

    if (err.response?.status === 404) {
      throw new Error(`${err.config.url} not found`)
    }
    if (err.response?.status === 401) {
      localStorage.removeItem('conf')
      window.location.replace('/web/login/?module=firma')
      throw new Error(`${err.config.url} not allowed `)
    }
    if (err.response?.status === 505) {
      throw new Error(`${err.config.url} server`)
    }
    return Promise.reject(err)
  }
)

// Add a request interceptor
/*
http.interceptors.request.use(
  (config) => {
    // Do something before request is sent
    return config
  },
  (error) => {
    // Do something with request error

    return Promise.reject(error)
  }
)
*/

export { http, httpFormData, httpDownload, axios }
