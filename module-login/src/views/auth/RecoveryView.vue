<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useMutation } from '@tanstack/vue-query'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Message from 'primevue/message'
import AuthCard from '@/components/AuthCard.vue'
import { ApiUser } from '@/api/apiUser'

const route = useRoute()
// El fragmento evita enviar el token en URLs HTTP o Referer.
const token = new URLSearchParams(route.hash.slice(1)).get('token') || ''
const resetting = computed(() => Boolean(token))
const email = ref('')
const password = ref('')
const confirm = ref('')
const validation = ref('')
const { postForgotPassword, postResetPassword } = ApiUser()
const { mutate, isPending, isSuccess, error } = useMutation({
  mutationFn: () =>
    resetting.value
      ? postResetPassword(token, password.value)
      : postForgotPassword(email.value.trim()),
  onSuccess: () => {
    password.value = ''
    confirm.value = ''
  },
})
function submit() {
  if (isPending.value || isSuccess.value) return
  validation.value = ''
  if (resetting.value && password.value !== confirm.value)
    validation.value = 'Las contraseñas no coinciden.'
  else if (resetting.value && new TextEncoder().encode(password.value).length > 72)
    validation.value = 'La contraseña no debe superar 72 bytes.'
  if (!validation.value) mutate()
}
onMounted(() => {
  document.title = 'Recuperar contraseña'
  if (token)
    window.history.replaceState(
      window.history.state,
      '',
      window.location.pathname + window.location.search,
    )
})
</script>

<template>
  <AuthCard
    :title="resetting ? 'Nueva contraseña' : 'Recuperar contraseña'"
    :description="
      resetting
        ? 'Elige una nueva contraseña para tu cuenta.'
        : 'Ingresa el correo asociado a tu cuenta.'
    "
  >
    <Message v-if="isSuccess" severity="success" :closable="false" role="status">
      {{
        resetting
          ? 'Tu contraseña fue actualizada. Ya puedes iniciar sesión.'
          : 'Si el correo corresponde a una cuenta, recibirás un enlace para restablecer tu contraseña. Revisa también la carpeta de correo no deseado.'
      }}
    </Message>
    <form v-else class="flex flex-col gap-4" @submit.prevent="submit">
      <template v-if="resetting">
        <div class="flex flex-col gap-2">
          <label for="reset-password">Nueva contraseña</label>
          <InputText
            id="reset-password"
            v-model="password"
            type="password"
            autocomplete="new-password"
            required
            minlength="12"
            maxlength="72"
            aria-describedby="reset-help"
            :disabled="isPending"
          />
          <small id="reset-help">Usa al menos 12 caracteres y un máximo de 72 bytes.</small>
        </div>
        <div class="flex flex-col gap-2">
          <label for="reset-confirm">Confirmar contraseña</label>
          <InputText
            id="reset-confirm"
            v-model="confirm"
            type="password"
            autocomplete="new-password"
            required
            :disabled="isPending"
          />
        </div>
      </template>
      <div v-else class="flex flex-col gap-2">
        <label for="recovery-email">Correo electrónico</label>
        <InputText
          id="recovery-email"
          v-model.trim="email"
          type="email"
          autocomplete="email"
          required
          maxlength="255"
          :disabled="isPending"
        />
      </div>
      <Message v-if="validation || error" severity="error" :closable="false" role="alert">{{
        validation || error.message
      }}</Message>
      <Button
        type="submit"
        :label="resetting ? 'Guardar contraseña' : 'Enviar enlace de recuperación'"
        :loading="isPending"
        :disabled="isPending"
      />
    </form>
  </AuthCard>
</template>
