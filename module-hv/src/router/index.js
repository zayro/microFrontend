import { createRouter, createWebHistory } from 'vue-router'
import { redirectToLogin, sessionState, validateSession } from '@/services/session'
import HvView from '../views/HvView.vue'

// Pagina de Error 404
import NotFoundView from '@/views/404/404.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/:catchAll(.*)',
      name: 'NotFound',
      component: NotFoundView,
    },
    {
      path: '/',
      name: 'defaultView',
      redirect: { name: 'hv' },
    },
    {
      path: '/hv',
      name: 'hv',
      component: HvView,
      meta: { requiresAuth: true },
    },
  ],
})

// Todo el modulo HV requiere sesion, incluidas las URLs directas y rutas nuevas.
router.beforeEach(async () => {
  if (await validateSession()) return true
  if (!sessionState.error) {
    redirectToLogin()
  }
  return false
})

export default router
