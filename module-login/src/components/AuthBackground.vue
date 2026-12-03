<script setup>
import { computed } from 'vue'
import { useLoginAppearance } from '@/stores/login-appearance'

const props = defineProps({ module: { type: String, default: 'hv' } })
const appearance = useLoginAppearance()
const background = computed(() => appearance.backgroundFor(props.module))
const backgroundStyle = computed(() => {
  return { '--login-background-image': background.value ? `url("${background.value}")` : 'none' }
})
</script>

<template>
  <main
    class="auth-background transition-colors duration-300"
    :class="{ 'has-background': !!background }"
    :style="backgroundStyle"
  >
    <slot />
  </main>
</template>

<style scoped>
.auth-background {
  min-height: 100dvh;
  color: var(--p-text-color);
  background: none;
}

.auth-background.has-background {
  background:
    linear-gradient(135deg, var(--p-surface-500, #e5e7eb) 0%, var(--p-surface-900, #cbd5e1) 100%),
    var(--login-background-image);
  background-blend-mode: overlay;
  background-position: center;
  background-size: cover;
  animation: gradient 35s ease infinite;
}

.auth-background :deep(.p-card) {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--p-content-background) 78%, transparent),
    color-mix(in srgb, var(--p-content-background) 62%, transparent)
  );
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
  border: 1px solid color-mix(in srgb, var(--p-content-border-color) 65%, transparent);
  box-shadow:
    0 8px 32px 0 rgba(31, 38, 135, 0.15),
    inset 0 0 0 1px rgba(255, 255, 255, 0.03);
  border-radius: 1.25rem;
  transition: all 0.3s ease-in-out;
}

.auth-background :deep(.p-card:hover) {
  transform: translateY(-5px);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--p-content-background) 84%, transparent),
    color-mix(in srgb, var(--p-content-background) 70%, transparent)
  );
  box-shadow:
    0 12px 40px 0 rgba(31, 38, 135, 0.2),
    inset 0 0 0 1px rgba(255, 255, 255, 0.05);
}

.auth-background :deep(.p-inputtext) {
  color: var(--p-text-color);
  background: color-mix(in srgb, var(--p-form-field-background) 65%, transparent);
  backdrop-filter: blur(5px);
  border: 1px solid color-mix(in srgb, var(--p-form-field-border-color) 65%, transparent);
}

.auth-background :deep(.p-inputtext:hover),
.auth-background :deep(.p-inputtext:focus) {
  background: color-mix(in srgb, var(--p-form-field-background) 78%, transparent);
  border-color: color-mix(in srgb, var(--p-primary-color) 60%, transparent);
}

@keyframes gradient {
  0%,
  100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}
</style>
