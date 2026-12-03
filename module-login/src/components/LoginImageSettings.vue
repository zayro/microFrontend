<script setup>
import { computed } from 'vue'
import Button from 'primevue/button'
import { loginBackgrounds, loginAvatars } from '@/config/login-images'
import { loginModules } from '@/config/login-modules'
import { useLoginAppearance } from '@/stores/login-appearance'

const props = defineProps({ module: { type: String, default: 'hv' } })
const appearance = useLoginAppearance()
const currentModule = computed(
  () => loginModules.find((option) => option.value === props.module) ?? loginModules[0],
)
</script>

<template>
  <section class="image-settings" aria-labelledby="login-images-title">
    <h2 id="login-images-title" class="text-2xl font-semibold">Imágenes del inicio de sesión</h2>
    <p class="text-[var(--p-text-muted-color)]">
      Los cambios se guardan automáticamente en este navegador y se aplican también al registro y la
      recuperación de contraseña.
    </p>

    <fieldset>
      <legend class="font-semibold mb-3">Fondo para {{ currentModule.label }}</legend>
      <div class="background-grid">
        <button
          type="button"
          class="image-option"
          :class="{ selected: !appearance.backgroundFor(currentModule.value) }"
          :aria-pressed="!appearance.backgroundFor(currentModule.value)"
          @click="appearance.resetBackground(currentModule.value)"
        >
          <span class="empty-background-preview" aria-hidden="true"><i class="pi pi-ban"></i></span>
          <span>Sin fondo</span>
        </button>
        <button
          v-for="image in loginBackgrounds"
          :key="image.id"
          type="button"
          class="image-option"
          :class="{ selected: appearance.backgroundFor(currentModule.value) === image.image }"
          :aria-pressed="appearance.backgroundFor(currentModule.value) === image.image"
          @click="appearance.setBackground(currentModule.value, image.id)"
        >
          <img :src="image.image" alt="" loading="lazy" />
          <span>{{ image.label }}</span>
        </button>
      </div>
      <Button
        class="mt-3"
        label="Quitar fondo del módulo"
        severity="secondary"
        outlined
        @click="appearance.resetBackground(currentModule.value)"
      />
    </fieldset>

    <fieldset>
      <legend class="font-semibold mb-3">Imagen sobre el formulario</legend>
      <img
        :src="appearance.avatar"
        alt="Vista previa de la imagen del formulario"
        class="avatar-preview"
      />
      <div class="avatar-grid">
        <button
          v-for="image in loginAvatars"
          :key="image.id"
          type="button"
          class="image-option"
          :class="{ selected: appearance.avatarId === image.id }"
          :aria-pressed="appearance.avatarId === image.id"
          @click="appearance.setAvatar(image.id)"
        >
          <img :src="image.image" alt="" loading="lazy" />
          <span>{{ image.label }}</span>
        </button>
      </div>
      <Button
        class="mt-3"
        label="Restaurar imagen del formulario"
        severity="secondary"
        outlined
        @click="appearance.setAvatar('default')"
      />
    </fieldset>
  </section>
</template>

<style scoped>
.image-settings {
  display: grid;
  gap: 1.5rem;
  text-align: left;
}
fieldset {
  border: 0;
  padding: 0;
  min-width: 0;
}
.background-grid,
.avatar-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}
.image-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  border: 2px solid var(--p-content-border-color);
  border-radius: 0.75rem;
  background: var(--p-content-background);
  color: var(--p-text-color);
  cursor: pointer;
  font: inherit;
}
.image-option.selected {
  border-color: var(--p-primary-color);
  background: var(--p-highlight-background);
}
.image-option:focus-visible {
  outline: 2px solid var(--p-primary-color);
  outline-offset: 3px;
}
.image-option img {
  width: 100%;
  height: 5rem;
  object-fit: cover;
  border-radius: 0.35rem;
}
.empty-background-preview {
  display: grid;
  place-items: center;
  width: 100%;
  height: 5rem;
  border: 1px dashed var(--p-content-border-color);
  border-radius: 0.35rem;
}
.avatar-grid img {
  object-fit: contain;
}
.avatar-preview {
  display: block;
  width: 6rem;
  height: 6rem;
  object-fit: contain;
  margin: 0 auto 1rem;
  border-radius: 50%;
}
@media (min-width: 480px) {
  .background-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
