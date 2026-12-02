import { createRouter, createWebHistory } from 'vue-router'
import liquidView from '@/views/login/liquidView.vue'
import themeView from '@/views/theme/themeView.vue'
import NotFoundView from '@/views/404/404.vue'
import CreateUserView from '@/views/auth/CreateUserView.vue'
import RecoveryView from '@/views/auth/RecoveryView.vue'

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/createUser', name: 'createUserView', component: CreateUserView },
    { path: '/recoveryPass', name: 'recoveryPass', component: RecoveryView },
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
