<script setup>
import { computed, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { openModule } from '@/services/module-session'
import { useMutation } from '@tanstack/vue-query'
import { useToast } from 'primevue/usetoast'
import Card from 'primevue/card'
import Select from 'primevue/select'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Avatar from 'primevue/avatar'
import { ApiUser } from '@/api/apiUser'
import AuthBackground from '@/components/AuthBackground.vue'
import { loginModules } from '@/config/login-modules'

import { useLoginAppearance } from '@/stores/login-appearance'

const form = reactive({ username: '', password: '' })
const appearance = useLoginAppearance()
const moduleOptions = loginModules
const route = useRoute()
const router = useRouter()
const selectedModule = computed({
  get: () =>
    moduleOptions.find((option) => option.value === route.query.module) ?? moduleOptions[0],
  set: (option) => router.replace({ query: { ...route.query, module: option.value } }),
})
const toast = useToast()

const validateForm = computed(() => form.username !== '' && form.password !== '')
const { postLoginAuth } = ApiUser()

const goRouteTheme = () =>
  router.push({ name: 'themeView', query: { module: selectedModule.value.value } })

const { mutate: mutateLogin, isPending } = useMutation({
  mutationFn: async ({ module, credentials }) => {
    const response = await postLoginAuth(credentials)
    openModule(module, response, credentials.username)
  },
  onError: (error) => {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: error.message || 'Error desconocido',
      life: 4000,
    })
  },
})

const handleLogin = () => {
  if (!validateForm.value || isPending.value) return
  mutateLogin({ module: selectedModule.value.value, credentials: { ...form } })
}

onMounted(() => {
  document.body.style.overflowX = 'hidden'
  document.body.style.overflowY = 'auto'
  document.title = 'Login'
  document.documentElement.style.setProperty('--animate-duration', '.9s')
  //document.body.style.background = `url(${imgBodyBackGround})`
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

          <div class="mb-5 text-left">
            <label for="login-module" class="mb-2 block font-medium text-[var(--p-text-color)]"
              >Módulos</label
            >
            <Select
              v-model="selectedModule"
              input-id="login-module"
              :options="moduleOptions"
              :disabled="isPending"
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
                type="password"
                class="flex-auto w-full"
                placeholder="Password"
                variant="filled"
              />
            </IconField>
          </div>

          <div class="flex items-center justify-center gap-3 mb-4">
            <Button
              type="button"
              label="Sign In"
              class="w-full"
              :loading="isPending"
              :disabled="!validateForm || isPending"
              @click="handleLogin"
            />
          </div>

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

          <Button
            type="button"
            label="Personalizar tema"
            icon="pi pi-palette"
            severity="secondary"
            outlined
            class="w-full mt-3"
            @click="goRouteTheme"
          />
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
