<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Message from 'primevue/message'
import AuthBackground from '@/components/AuthBackground.vue'
import { ApiUser } from '@/api/apiUser'
import { loginModules } from '@/config/login-modules'
import { restoreLoginSession } from '@/services/login-session'
import { clearModuleSessions, moduleDestinations, openModule } from '@/services/module-session'

const route = useRoute()
const router = useRouter()
const api = ApiUser()
const session = ref(null)
const checking = ref(true)
const opening = ref('')
const error = ref('')
let mounted = true
let interval
const modules = computed(() => {
  const seen = new Set()
  return (session.value?.profile.modules ?? []).flatMap((module) => {
    const known = loginModules.find((entry) => entry.value === module?.code)
    if (!known || module.active === false || seen.has(module.code)) return []
    const permissions = session.value.profile.conf?.permissions
    if (module.code === 'admin' && (!Array.isArray(permissions) || !permissions.includes('admin')))
      return []
    seen.add(module.code)
    return [
      {
        ...known,
        label: typeof module.name === 'string' && module.name.trim() ? module.name : known.label,
      },
    ]
  })
})
const icons = { hv: 'pi pi-id-card', admin: 'pi pi-cog', firma: 'pi pi-file-edit' }
const login = (expired = false) =>
  router.replace({
    name: 'defaultView',
    query: { module: route.query.module, ...(expired ? { sessionError: 'expired' } : {}) },
  })

async function refresh() {
  if (opening.value) return
  checking.value = true
  error.value = ''
  try {
    const verified = await restoreLoginSession((token) => api.getSession(token), route.query.module)
    if (!mounted) return
    session.value = verified
    if (!verified) await login(true)
  } catch (err) {
    if (mounted) {
      session.value = null
      error.value = err.message || 'No se pudo verificar tu sesión. Intenta nuevamente.'
    }
  } finally {
    if (mounted) checking.value = false
  }
}

async function enter(module) {
  if (opening.value || checking.value || !session.value) return
  const previousToken = session.value.token
  opening.value = module.value
  error.value = ''
  let verified = false
  try {
    const current = await restoreLoginSession((token) => api.getSession(token), route.query.module)
    if (!mounted) return
    session.value = current
    if (!current) {
      await login(true)
      return
    }
    verified = true
    if (current.token !== previousToken) {
      error.value = 'La sesión cambió. Selecciona nuevamente un módulo.'
      return
    }
    openModule(
      module.value,
      { ...current.profile, token: current.token },
      current.profile.user.username,
    )
  } catch (err) {
    if (mounted) {
      if (!verified) session.value = null
      error.value = err.message || 'No se pudo abrir el módulo. Intenta nuevamente.'
    }
  } finally {
    if (mounted) opening.value = ''
  }
}

async function logout() {
  if (opening.value) return
  try {
    clearModuleSessions()
    session.value = null
    await login()
  } catch {
    error.value =
      'No se pudo cerrar la sesión. Revisa el almacenamiento del navegador e intenta nuevamente.'
  }
}

function onVisible() {
  if (document.visibilityState === 'visible' && !checking.value && !opening.value) void refresh()
}
function onStorage(event) {
  if (
    event.key === null ||
    Object.values(moduleDestinations).some((module) => module.storageKey === event.key)
  ) {
    session.value = null
    if (!checking.value && !opening.value) void refresh()
  }
}
onMounted(() => {
  document.title = 'Tus módulos'
  document.body.style.overflowY = 'auto'
  void refresh()
  window.addEventListener('focus', onVisible)
  window.addEventListener('storage', onStorage)
  document.addEventListener('visibilitychange', onVisible)
  interval = window.setInterval(onVisible, 60000)
})
onUnmounted(() => {
  mounted = false
  window.clearInterval(interval)
  window.removeEventListener('focus', onVisible)
  window.removeEventListener('storage', onStorage)
  document.removeEventListener('visibilitychange', onVisible)
})
</script>

<template>
  <AuthBackground
    class="session-page"
    :module="typeof route.query.module === 'string' ? route.query.module : 'hv'"
  >
    <Card class="session-card">
      <template #content>
        <header class="mb-6">
          <h1 class="text-3xl font-semibold">Tus módulos</h1>
          <p v-if="session && !checking" class="mt-2 muted">
            {{ session.profile.user.nombrecompleto || session.profile.user.username }}, selecciona
            el módulo al que deseas ingresar.
          </p>
          <p v-else-if="checking" class="mt-2 muted" role="status">
            <i class="pi pi-spin pi-spinner" aria-hidden="true"></i> Verificando tu sesión…
          </p>
        </header>
        <Message v-if="error" severity="error" :closable="false" role="alert" class="mb-4">{{
          error
        }}</Message>
        <Message
          v-if="session && !checking && !modules.length"
          severity="warn"
          :closable="false"
          class="mb-4"
          >Tu cuenta no tiene módulos disponibles. Solicita la asignación a un
          administrador.</Message
        >
        <div v-if="session && !checking" class="module-grid">
          <Button
            v-for="module in modules"
            :key="module.value"
            :label="module.label"
            :icon="icons[module.value]"
            class="module-button"
            outlined
            :loading="opening === module.value"
            :disabled="!!opening"
            @click="enter(module)"
          />
        </div>
        <div class="session-actions mt-6">
          <Button
            label="Actualizar módulos"
            icon="pi pi-refresh"
            severity="secondary"
            outlined
            :loading="checking"
            :disabled="checking || !!opening"
            @click="refresh"
          />
          <Button
            :label="session ? 'Cerrar sesión / cambiar cuenta' : 'Ir al inicio de sesión'"
            icon="pi pi-sign-out"
            severity="secondary"
            text
            :disabled="!!opening"
            @click="logout"
          />
        </div>
      </template>
    </Card>
  </AuthBackground>
</template>

<style scoped>
.session-page {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 1.5rem 1rem;
}
.session-card {
  width: 100%;
  max-width: 54rem;
  padding: clamp(0.5rem, 2vw, 1.5rem);
}
.muted {
  color: var(--p-text-muted-color);
}
.module-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 1rem;
}
.module-button {
  min-height: 5rem;
}
.session-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: space-between;
}
</style>
