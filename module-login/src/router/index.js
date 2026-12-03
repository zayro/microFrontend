import { createRouter, createWebHistory } from 'vue-router'
import liquidView from '@/views/login/liquidView.vue'
import themeView from '@/views/theme/themeView.vue'
import NotFoundView from '@/views/404/404.vue'
import CreateUserView from '@/views/auth/CreateUserView.vue'
import RecoveryView from '@/views/auth/RecoveryView.vue'
import WelcomeView from '@/views/welcome/welcomeView.vue'
import { ApiUser } from '@/api/apiUser'
import { getAdminToken } from '@/services/admin-session'
import { storedLoginSession } from '@/services/login-session'
import { clearModuleSessions } from '@/services/module-session'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/accesos',
      name: 'sessionModules',
      component: () => import('@/views/login/SessionModulesView.vue'),
    },
    { path: '/createUser', name: 'createUserView', component: CreateUserView },
    { path: '/recoveryPass', name: 'recoveryPass', component: RecoveryView },
    {
      path: '/welcome',
      name: 'welcomeView',
      component: WelcomeView,
      meta: { requiresAdmin: true },
    },
    {
      path: '/welcome/modulos',
      name: 'modulesView',
      component: () => import('@/views/welcome/ModulesView.vue'),
      meta: { requiresAdmin: true },
    },
    {
      path: '/',
      alias: ['/default', '/liquid'],
      name: 'defaultView',
      component: liquidView,
      meta: { label: 'Login' },
    },
    { path: '/theme', name: 'themeView', component: themeView, meta: { label: 'Tema' } },
    { path: '/:catchAll(.*)', name: 'NotFound', component: NotFoundView },
  ],
})

router.beforeEach(async (to) => {
  if (to.name === 'defaultView' || to.name === 'sessionModules') {
    try {
      const stored = storedLoginSession(to.query.module)
      if (stored.candidate) {
        // La vista valida en el servidor antes de mostrar cualquier módulo.
        return to.name === 'defaultView'
          ? { name: 'sessionModules', query: to.query, replace: true }
          : true
      }
      if (stored.hadSession) clearModuleSessions()
      if (
        to.name === 'sessionModules' ||
        (stored.hadSession && to.query.sessionError !== 'expired')
      ) {
        return {
          name: 'defaultView',
          query: { ...to.query, ...(stored.hadSession ? { sessionError: 'expired' } : {}) },
          replace: true,
        }
      }
    } catch {
      // Permite informar el error y reintentar sin exponer datos de una sesión sin verificar.
      return to.name === 'defaultView'
        ? { name: 'sessionModules', query: to.query, replace: true }
        : true
    }
    return true
  }
  if (!to.meta.requiresAdmin) return true
  const login = { name: 'defaultView', query: { module: 'admin' } }
  const token = getAdminToken()
  if (!token) return login
  try {
    const session = await ApiUser().getSession(token, 'admin')
    if (session.conf?.permissions?.includes('admin')) return true
    return { ...login, query: { ...login.query, sessionError: 'forbidden' } }
  } catch (error) {
    if (error.status === 401) localStorage.removeItem('conf_admin')
    return {
      ...login,
      query: { ...login.query, sessionError: error.status === 403 ? 'forbidden' : 'unavailable' },
    }
  }
})

export default router
