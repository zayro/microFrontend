import { CONSTANT } from '@/env/index.js'
import { authorizedFetch as fetch } from '@/services/module-access'

const API_V1 = CONSTANT.URL.API_V1
const API_V2 = CONSTANT.URL.API_V2

export function ApiInducciones() {
  // Ejemplo de postLogin en apiUser.js
  async function fetchInducciones(identificacion) {
    try {
      const response = await fetch(API_V2 + '/general/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'vista_inducciones',
          fields: '*',
          where: { nroidentificacion: identificacion },
          db_name: 'accessgu',
        }),
      })
      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(errorData?.message || 'Error al obtener las inducciones')
      } else {
        return await response.json()
      }
    } catch (error) {
      console.error('Error en fetchInducciones:', error)
      throw error
    }
  }

  async function getFileInducciones(FILE) {
    try {
      const response = await fetch(API_V1 + '/pdf/getFile?file_name=' + FILE, {
        method: 'GET',
        headers: { 'Content-Type': 'application/pdf' },
      })
      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(errorData?.message || 'Error al obtener las inducciones')
      } else {
        return await response.json()
      }
    } catch (error) {
      console.error('Error en fetchInducciones:', error)
      throw error
    }
  }
  return {
    fetchInducciones,
    getFileInducciones,
  }
}
