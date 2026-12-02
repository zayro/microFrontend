<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useMutation } from '@tanstack/vue-query'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Message from 'primevue/message'
import AuthCard from '@/components/AuthCard.vue'
import { ApiUser } from '@/api/apiUser'

const form = reactive({ username: '', email: '', password: '', confirm: '' })
const validation = ref('')
const { postRegisterUser } = ApiUser()
const { mutate, isPending, isSuccess, error, data, reset } = useMutation({
  mutationFn: postRegisterUser,
  onSuccess: () => {
    form.password = ''
    form.confirm = ''
  },
})
function submit() {
  if (isPending.value || isSuccess.value) return
  validation.value = ''
  if (form.password !== form.confirm) validation.value = 'Las contraseñas no coinciden.'
  else if (new TextEncoder().encode(form.password).length > 72)
    validation.value = 'La contraseña no debe superar 72 bytes.'
  if (validation.value) return
  mutate({ username: form.username.trim(), email: form.email.trim(), password: form.password })
}
function clearFeedback() {
  validation.value = ''
  reset()
}
onMounted(() => {
  document.title = 'Crear usuario'
})
</script>

<template>
  <AuthCard title="Crear usuario" description="Registra tus datos para solicitar una cuenta.">
    <Message v-if="isSuccess" severity="success" :closable="false" role="status">
      {{ data?.message || 'Usuario creado. Pendiente de habilitación por un administrador.' }}
    </Message>
    <form
      v-else
      class="flex flex-col gap-4"
      @submit.prevent="submit"
      @input="clearFeedback"
      :aria-busy="isPending"
    >
      <div class="flex flex-col gap-2">
        <label for="register-username">Usuario</label>
        <InputText
          id="register-username"
          v-model.trim="form.username"
          autocomplete="username"
          required
          maxlength="255"
          pattern=".*\S.*"
          :disabled="isPending"
        />
      </div>
      <div class="flex flex-col gap-2">
        <label for="register-email">Correo electrónico</label>
        <InputText
          id="register-email"
          v-model.trim="form.email"
          type="email"
          autocomplete="email"
          required
          maxlength="255"
          :disabled="isPending"
        />
      </div>
      <div class="flex flex-col gap-2">
        <label for="register-password">Contraseña</label>
        <InputText
          id="register-password"
          v-model="form.password"
          type="password"
          autocomplete="new-password"
          required
          minlength="12"
          maxlength="72"
          aria-describedby="password-help"
          :disabled="isPending"
        />
        <small id="password-help">Usa al menos 12 caracteres y un máximo de 72 bytes.</small>
      </div>
      <div class="flex flex-col gap-2">
        <label for="register-confirm">Confirmar contraseña</label>
        <InputText
          id="register-confirm"
          v-model="form.confirm"
          type="password"
          autocomplete="new-password"
          required
          :disabled="isPending"
        />
      </div>
      <Message v-if="validation || error" severity="error" :closable="false" role="alert">{{
        validation || error.message
      }}</Message>
      <Button type="submit" label="Crear usuario" :loading="isPending" :disabled="isPending" />
    </form>
  </AuthCard>
</template>
