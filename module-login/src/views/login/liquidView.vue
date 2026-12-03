<script setup>
import { computed, reactive, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { moduleDestinations, openModule } from '@/services/module-session'
import { storedLoginSession } from '@/services/login-session'
import { useMutation } from '@tanstack/vue-query'
import Card from 'primevue/card'
import Select from 'primevue/select'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Avatar from 'primevue/avatar'
import Message from 'primevue/message'
import { ApiUser } from '@/api/apiUser'
import AuthBackground from '@/components/AuthBackground.vue'
import { loginModules } from '@/config/login-modules'

import { useLoginAppearance } from '@/stores/login-appearance'

const form = reactive({ username: '', password: '' })
const appearance = useLoginAppearance()
const moduleOptions = ref([])
const loadingModules = ref(true)
const catalogFeedback = ref(null)
const feedback = ref(null)
const redirecting = ref(false)
const retrySeconds = ref(0)
let retryTimer
let mounted = true
const route = useRoute()
const router = useRouter()
const selectedModule = computed({
  get: () =>
    moduleOptions.value.find((option) => option.value === route.query.module) ??
    moduleOptions.value[0] ??
    loginModules[0],
  set: (option) => {
    if (option) router.replace({ query: { ...route.query, module: option.value } })
  },
})

const validateForm = computed(
  () =>
    form.username.trim() !== '' &&
    form.password !== '' &&
    !loadingModules.value &&
    moduleOptions.value.length > 0 &&
    retrySeconds.value === 0,
)
const { postLoginAuth } = ApiUser()

const { mutate: mutateLogin, isPending } = useMutation({
  retry: false,
  mutationFn: async ({ module, credentials }) => {
    const response = await postLoginAuth({ ...credentials, module })
    if (!mounted) return
    if (module !== selectedModule.value.value)
      throw new Error('El módulo seleccionado cambió. Intenta ingresar nuevamente.')
    openModule(module, response, credentials.username)
  },
  onMutate: () => {
    feedback.value = null
  },
  onSuccess: () => {
    if (!mounted) return
    redirecting.value = true
    feedback.value = {
      severity: 'success',
      title: 'Acceso autorizado',
      detail: `Abriendo ${selectedModule.value.label}…`,
    }
    form.password = ''
  },
  onError: (error) => {
    if (!mounted) return
    redirecting.value = false
    feedback.value = {
      severity: error.status === 403 || error.status === 429 ? 'warn' : 'error',
      status: error.status,
      title:
        error.status === 403
          ? 'Acceso no permitido'
          : error.status === 429
            ? 'Espera para reintentar'
            : 'No se pudo ingresar',
      detail: error.message || 'No se pudo completar el acceso. Intenta nuevamente.',
    }
    if (error.status === 429) {
      window.clearInterval(retryTimer)
      const until = Date.now() + (error.retryAfterSeconds || 60) * 1000
      retrySeconds.value = Math.max(1, Math.ceil((until - Date.now()) / 1000))
      retryTimer = window.setInterval(() => {
        retrySeconds.value = Math.max(0, Math.ceil((until - Date.now()) / 1000))
        if (!retrySeconds.value) {
          window.clearInterval(retryTimer)
          if (feedback.value?.status === 429) feedback.value = null
        }
      }, 1000)
    }
  },
})
const busy = computed(() => isPending.value || redirecting.value)

watch(
  () => [form.username, form.password, route.query.module],
  () => {
    if (!busy.value && !retrySeconds.value) feedback.value = null
  },
)

const handleLogin = () => {
  if (!validateForm.value || busy.value) return
  mutateLogin({ module: selectedModule.value.value, credentials: { ...form } })
}

async function loadModules() {
  if (busy.value) return
  loadingModules.value = true
  catalogFeedback.value = null
  try {
    const result = await ApiUser().getLoginModules()
    if (!mounted) return
    if (!Array.isArray(result.modules))
      throw new Error('El servidor no devolvió una lista válida de módulos. Intenta nuevamente.')
    const seen = new Set()
    moduleOptions.value = result.modules.flatMap((module) => {
      const option = loginModules.find((entry) => entry.value === module?.code)
      if (!option || module.active === false || seen.has(option.value)) return []
      seen.add(option.value)
      return [
        {
          ...option,
          label: typeof module.name === 'string' && module.name.trim() ? module.name : option.label,
        },
      ]
    })
    if (!moduleOptions.value.length)
      catalogFeedback.value = {
        severity: 'warn',
        detail: 'No hay módulos disponibles para ingresar en este momento.',
      }
  } catch (error) {
    if (mounted) {
      moduleOptions.value = []
      catalogFeedback.value = {
        severity: 'error',
        detail: error.message || 'No se pudieron cargar los módulos.',
      }
    }
  } finally {
    if (mounted) loadingModules.value = false
  }
}

function resumeOnFocus() {
  if (busy.value) return
  try {
    if (storedLoginSession(route.query.module).candidate)
      void router.replace({ name: 'sessionModules', query: route.query })
  } catch {
    /* La comprobación de sesión mostrará el error al navegar o reintentar. */
  }
}
function resumeOnStorage(event) {
  if (
    event.key === null ||
    Object.values(moduleDestinations).some((module) => module.storageKey === event.key)
  )
    resumeOnFocus()
}

onMounted(() => {
  if (route.query.sessionError) {
    feedback.value = {
      severity: 'warn',
      title: 'Revisa tu acceso',
      detail:
        route.query.sessionError === 'forbidden'
          ? 'Tu cuenta no tiene acceso a Administración. Solicita la asignación a un administrador.'
          : route.query.sessionError === 'expired'
            ? 'Tu sesión terminó o venció. Inicia sesión nuevamente.'
            : 'No se pudo verificar tu sesión. Intenta ingresar nuevamente.',
    }
  }
  document.body.style.overflowX = 'hidden'
  document.body.style.overflowY = 'auto'
  document.title = 'Login'
  document.documentElement.style.setProperty('--animate-duration', '.9s')
  void loadModules()
  window.addEventListener('focus', resumeOnFocus)
  window.addEventListener('storage', resumeOnStorage)
})
onUnmounted(() => {
  mounted = false
  window.clearInterval(retryTimer)
  window.removeEventListener('focus', resumeOnFocus)
  window.removeEventListener('storage', resumeOnStorage)
})
</script>

<template>
  <AuthBackground
    class="flex flex-col min-h-screen items-center justify-between"
    :module="selectedModule.value"
  >
    <div class="flex items-center justify-center flex-1 w-full">
      <Card
        class="flex flex-col text-center py-8 px-6 rounded-2xl w-full max-w-md shadow-lg backdrop-blur-md transition-colors duration-300"
      >
        <template #content>
          <div class="text-center mb-6">
            <Avatar :image="appearance.avatar" class="mx-auto mb-2" shape="circle" />
            <div class="text-3xl font-semibold mb-2 text-[var(--p-text-color)]">Welcome Back</div>
            <span class="font-medium leading-6 text-[var(--p-text-secondary)]"
              >¿No tienes una cuenta?</span
            >
            <RouterLink
              class="font-medium no-underline ml-2 cursor-pointer text-[var(--p-primary-600)] hover:underline"
              :to="{ name: 'createUserView', query: { module: selectedModule.value } }"
              >Crear usuario</RouterLink
            >
          </div>

          <Message
            v-if="catalogFeedback"
            :severity="catalogFeedback.severity"
            :closable="false"
            class="mb-4"
            role="alert"
          >
            <p>{{ catalogFeedback.detail }}</p>
            <Button
              type="button"
              label="Reintentar carga de módulos"
              severity="secondary"
              text
              :loading="loadingModules"
              :disabled="busy || loadingModules"
              @click="loadModules"
            />
          </Message>
          <Message
            v-if="feedback"
            id="login-feedback"
            :severity="feedback.severity"
            :closable="false"
            class="mb-4"
            :role="feedback.severity === 'success' ? 'status' : 'alert'"
          >
            <strong>{{ feedback.title }}</strong>
            <p>{{ feedback.detail }}</p>
          </Message>
          <p v-if="retrySeconds" class="mb-4 text-sm" role="status">
            Puedes reintentar en {{ retrySeconds }} s.
          </p>

          <form :aria-busy="busy || loadingModules" @submit.prevent="handleLogin">
            <div class="mb-5 text-left">
              <label for="login-module" class="mb-2 block font-medium text-[var(--p-text-color)]"
                >Módulos</label
              >
              <Select
                v-model="selectedModule"
                input-id="login-module"
                :options="moduleOptions"
                :disabled="busy || loadingModules"
                :loading="loadingModules"
                option-label="label"
                aria-label="Módulos"
                class="w-full"
              />
            </div>

            <div class="flex items-center justify-center gap-3 mb-4">
              <IconField icon-position="left" class="w-full">
                <InputIcon id="username" class="pi pi-user" />
                <InputText
                  v-model.trim="form.username"
                  id="login-username"
                  autocomplete="username"
                  aria-label="Usuario"
                  :aria-invalid="feedback?.status === 401"
                  :aria-describedby="feedback ? 'login-feedback' : undefined"
                  :disabled="busy"
                  required
                  type="text"
                  class="flex-auto w-full"
                  placeholder="Username"
                  variant="filled"
                />
              </IconField>
            </div>

            <div class="flex items-center justify-center gap-3 mb-4">
              <IconField icon-position="left" class="w-full">
                <InputIcon class="pi pi-lock" />
                <InputText
                  v-model="form.password"
                  id="login-password"
                  autocomplete="current-password"
                  aria-label="Contraseña"
                  :aria-invalid="feedback?.status === 401"
                  :aria-describedby="feedback ? 'login-feedback' : undefined"
                  :disabled="busy"
                  required
                  type="password"
                  class="flex-auto w-full"
                  placeholder="Password"
                  variant="filled"
                />
              </IconField>
            </div>

            <div class="flex items-center justify-center gap-3 mb-4">
              <Button
                type="submit"
                :label="redirecting ? 'Abriendo módulo…' : 'Ingresar'"
                class="w-full"
                :loading="busy"
                :disabled="!validateForm || busy"
              />
            </div>
          </form>

          <div class="flex items-center justify-center gap-2 mb-2">
            <span class="font-medium text-[var(--p-text-secondary)]">
              <RouterLink
                class="font-semibold cursor-pointer hover:text-[var(--p-primary-500)] transition-colors duration-300"
                :to="{ name: 'recoveryPass', query: { module: selectedModule.value } }"
              >
                ¿Olvidaste tu contraseña?
              </RouterLink>
            </span>
          </div>
        </template>
      </Card>
    </div>
  </AuthBackground>
</template>

<style scoped>
.p-avatar {
  width: 100px;
  height: 100px;
  border: none !important;
  box-shadow:
    0 8px 32px rgba(31, 38, 135, 0.25),
    0 4px 12px rgba(0, 0, 0, 0.15);
  transition: all 0.3s ease-in-out;
}

.p-avatar:hover {
  transform: translateY(-2px);
  box-shadow:
    0 12px 40px rgba(31, 38, 135, 0.35),
    0 8px 20px rgba(0, 0, 0, 0.2);
}
</style>
