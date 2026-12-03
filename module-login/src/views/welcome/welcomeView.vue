<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Dock from 'primevue/dock'
import { clearModuleSessions } from '@/services/module-session'
import UserAdministrationDialog from '@/components/UserAdministrationDialog.vue'

const route = useRoute()
const router = useRouter()
const activeResource = ref(null)

const dockItems = [
  {
    label: 'Módulos', icon: 'pi pi-th-large',
    command: () => router.push({ name: 'modulesView', query: { module: 'admin' } }),
  },
  {
    label: 'Roles',
    icon: 'pi pi-shield',
    opensDialog: true,
    command: () => {
      activeResource.value = 'roles'
    },
  },
  {
    label: 'Validaciones', icon: 'pi pi-verified', opensDialog: true,
    command: () => { activeResource.value = 'validations' },
  },
  {
    label: 'Información de usuarios', icon: 'pi pi-users', opensDialog: true,
    command: () => { activeResource.value = 'information' },
  },
  {
    label: 'Tema',
    icon: 'pi pi-palette',
    command: () => router.push({ name: 'themeView', query: { module: route.query.module } }),
  },
  {
    label: 'Cerrar sesión',
    icon: 'pi pi-sign-out',
    command: () => {
      const login = router.resolve({ name: 'defaultView', query: { module: route.query.module } })
      clearModuleSessions()
      // Reload to discard the session state already loaded into memory.
      window.location.replace(login.href)
    },
  },
]

onMounted(() => {
  document.title = 'Bienvenido'
})
</script>

<template>
  <main class="welcome">
    <div class="welcome-intro">
      <span class="welcome-mark" aria-hidden="true">
        <i class="pi pi-th-large"></i>
      </span>
      <h1>Bienvenido</h1>
    </div>

    <Dock :model="dockItems" class="welcome-dock" position="bottom" aria-label="Accesos rápidos">
      <template #item="{ item, props }">
        <button
          v-bind="props.action"
          class="welcome-dock-action"
          type="button"
          data-pc-section="itemlink"
          :aria-haspopup="item.opensDialog ? 'dialog' : undefined"
          @click.stop="item.command()"
        >
          <span class="welcome-dock-icon" aria-hidden="true">
            <i :class="item.icon"></i>
          </span>
          <span class="welcome-dock-label">{{ item.label }}</span>
        </button>
      </template>
    </Dock>

    <UserAdministrationDialog :resource="activeResource" @close="activeResource = null" />
  </main>
</template>

<style scoped>
.welcome {
  --welcome-ground: var(--p-content-background, #fff);
  --welcome-ink: var(--p-text-color, #18181b);
  --welcome-muted: var(--p-text-muted-color, #52525b);
  --welcome-line: var(--p-content-border-color, #e4e4e7);
  --welcome-accent: var(--p-primary-color, #047857);
  --welcome-highlight: color-mix(in srgb, var(--welcome-accent) 12%, var(--welcome-ground));

  display: grid;
  grid-template-rows: 1fr auto;
  min-block-size: 100vh;
  min-block-size: 100dvh;
  padding: 1rem 1rem max(1.5rem, env(safe-area-inset-bottom));
  background:
    radial-gradient(ellipse at 50% 12%, var(--welcome-highlight), transparent 62%),
    var(--welcome-ground);
  color: var(--welcome-ink);
}

.welcome-intro {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1rem;
  padding-block: 2rem;
  text-align: center;
}

.welcome-mark {
  display: grid;
  inline-size: 3.75rem;
  block-size: 3.75rem;
  place-items: center;
  border: 1px solid var(--welcome-line);
  border-radius: 1.25rem;
  background: var(--welcome-ground);
  color: var(--welcome-accent);
}

.welcome-mark .pi {
  font-size: 1.5rem;
}

.welcome-intro h1 {
  margin: 0;
  font-size: clamp(2.25rem, 8vw, 4.5rem);
  font-weight: 650;
  line-height: 1.05;
  letter-spacing: -0.06em;
}

.welcome > .welcome-dock {
  position: relative;
  inset: auto;
  width: fit-content;
  max-width: 100%;
  justify-self: center;
}

.welcome-dock :deep(.p-dock-list-container) {
  padding: 0.375rem;
  border: 1px solid var(--welcome-line);
  border-radius: 1.5rem;
  background: color-mix(in srgb, var(--welcome-ground) 90%, transparent);
  box-shadow: 0 0.75rem 2rem -1rem rgb(0 0 0 / 26%);
  backdrop-filter: blur(12px);
}

.welcome-dock :deep(.p-dock-list) {
  gap: 0.25rem;
  outline: none;
}

.welcome-dock :deep(.p-dock-item),
.welcome-dock :deep(.p-dock-item-content) {
  min-inline-size: 0;
  flex: 1;
}

.welcome-dock :deep(.welcome-dock-action) {
  display: grid;
  width: 100%;
  height: auto;
  min-height: 4.5rem;
  grid-template-rows: auto 1fr;
  justify-items: center;
  align-items: center;
  gap: 0.25rem;
  padding: 0.375rem clamp(0.25rem, 2vw, 0.875rem);
  border-radius: 1rem;
  color: var(--welcome-muted);
  cursor: pointer;
}

.welcome-dock-icon {
  display: grid;
  inline-size: 2.375rem;
  block-size: 2.375rem;
  place-items: center;
  border-radius: 0.75rem;
  background: var(--welcome-highlight);
  color: var(--welcome-accent);
  transition: transform 160ms ease;
}

.welcome-dock-icon .pi {
  font-size: 1.125rem;
}

.welcome-dock-label {
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
}

.welcome-dock :deep(.p-dock-list:focus-visible .p-focus .welcome-dock-action),
.welcome-dock-action:focus-visible {
  outline: 2px solid var(--welcome-accent);
  outline-offset: -2px;
}

@media (hover: hover) {
  .welcome-dock-action:hover {
    background: var(--welcome-highlight);
    color: var(--welcome-ink);
  }
}

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .welcome-dock-action:hover .welcome-dock-icon {
    transform: translateY(-0.125rem);
  }
}

</style>
