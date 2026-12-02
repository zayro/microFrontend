<script setup>
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import Card from 'primevue/card'
import AuthBackground from '@/components/AuthBackground.vue'
import { useLoginAppearance } from '@/stores/login-appearance'

defineProps({ title: { type: String, required: true }, description: { type: String, default: '' } })
const route = useRoute()
const appearance = useLoginAppearance()
onMounted(() => {
  document.body.style.overflowY = 'auto'
})
</script>

<template>
  <AuthBackground
    class="auth-page"
    :module="typeof route.query.module === 'string' ? route.query.module : 'hv'"
  >
    <Card class="auth-card">
      <template #content>
        <header class="text-center mb-6">
          <img :src="appearance.avatar" alt="" class="w-20 h-20 mx-auto mb-4 object-contain" />
          <h1 class="text-3xl font-semibold mb-2">{{ title }}</h1>
          <p class="text-[var(--p-text-muted-color)]">{{ description }}</p>
        </header>
        <slot />
        <RouterLink
          :to="{ name: 'defaultView', query: { module: route.query.module } }"
          class="back-link"
        >
          <i class="pi pi-arrow-left" aria-hidden="true" /> Volver al inicio de sesión
        </RouterLink>
      </template>
    </Card>
  </AuthBackground>
</template>

<style scoped>
.auth-page {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 1.5rem 1rem;
}
.auth-card {
  width: 100%;
  max-width: 30rem;
  padding: 1rem;
  border-radius: 1.25rem;
}
.back-link {
  display: block;
  text-align: center;
  margin-top: 1.5rem;
  color: var(--p-primary-color);
}
.back-link:hover {
  text-decoration: underline;
}
</style>
