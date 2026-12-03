export function getAdminToken() {
  try {
    const token = JSON.parse(localStorage.getItem('conf_admin') || '{}')?.token
    return typeof token === 'string' && token.trim() ? token : null
  } catch {
    return null
  }
}

export function endAdminSession() {
  localStorage.removeItem('conf_admin')
  window.location.replace('/web/login/?module=admin')
}
