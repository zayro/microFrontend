<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import ToggleSwitch from 'primevue/toggleswitch'
import Message from 'primevue/message'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import { authAdminApi } from '@/api/apiAuthAdmin'

const router = useRouter()
const modules = ref([])
const users = ref([])
const selectedUser = ref(null)
const loadedUser = ref(null)
const selectedModules = ref([])
const assignedModules = ref([])
const loading = ref(false)
const loadingUser = ref(false)
const saving = ref(false)
const savingModule = ref(false)
const draft = ref(null)
const error = ref('')
const success = ref('')
let userSearch = 0
let accessRequest = 0
let searchTimer

async function loadCatalog() {
  modules.value = (await authAdminApi.modules()).modules
}

async function searchUsers(query = '') {
  const version = ++userSearch
  try {
    const result = await authAdminApi.users(query)
    if (version === userSearch)
      users.value = result.rows.map((user) => ({
        ...user,
        label: `${user.id_users} · ${user.username} · ${user.email}`,
      }))
  } catch (err) {
    if (version === userSearch) error.value = err.message
  }
}

function filterUsers(event) {
  window.clearTimeout(searchTimer)
  searchTimer = window.setTimeout(() => searchUsers(event.value), 300)
}

async function loadAccess() {
  const version = ++accessRequest
  loadedUser.value = null
  selectedModules.value = []
  assignedModules.value = []
  error.value = ''
  success.value = ''
  if (!selectedUser.value) return
  loadingUser.value = true
  try {
    const result = await authAdminApi.userModules(selectedUser.value.id_users)
    if (version !== accessRequest) return
    loadedUser.value = result.user
    assignedModules.value = result.modules
    selectedModules.value = result.modules
      .filter((module) => module.enabled)
      .map((module) => module.id_modules)
  } catch (err) {
    if (version === accessRequest) error.value = err.message
  } finally {
    if (version === accessRequest) loadingUser.value = false
  }
}

async function saveAccess() {
  if (!loadedUser.value || saving.value) return
  saving.value = true
  error.value = ''
  success.value = ''
  try {
    await authAdminApi.assignModules(loadedUser.value.id_users, selectedModules.value)
    success.value = `Accesos guardados para ${loadedUser.value.username}.`
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

async function saveModule() {
  if (!draft.value?.name?.trim() || savingModule.value) return
  savingModule.value = true
  error.value = ''
  success.value = ''
  try {
    await authAdminApi.updateModule(draft.value.id_modules, {
      name: draft.value.name.trim(),
      active: draft.value.active,
    })
    draft.value = null
    await loadCatalog()
    if (loadedUser.value) {
      const current = await authAdminApi.userModules(loadedUser.value.id_users)
      assignedModules.value = current.modules
    }
    success.value = 'Módulo actualizado correctamente.'
  } catch (err) {
    error.value = err.message
  } finally {
    savingModule.value = false
  }
}

onMounted(async () => {
  document.title = 'Módulos y accesos'
  loading.value = true
  try {
    await loadCatalog()
    await searchUsers()
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
})
onBeforeUnmount(() => {
  userSearch++
  accessRequest++
  window.clearTimeout(searchTimer)
})
</script>

<template>
  <main class="modules-page">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-3xl font-semibold">Módulos y accesos</h1>
        <p class="muted mt-2">Administra los módulos disponibles y el acceso de cada usuario.</p>
      </div>
      <Button
        label="Volver a bienvenida"
        icon="pi pi-arrow-left"
        outlined
        severity="secondary"
        @click="router.push({ name: 'welcomeView', query: { module: 'admin' } })"
      />
    </header>
    <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
    <Message v-if="success" severity="success" :closable="false">{{ success }}</Message>

    <section class="panel" aria-labelledby="module-catalog">
      <h2 id="module-catalog" class="text-xl font-semibold mb-4">Catálogo de módulos</h2>
      <DataTable :value="modules" :loading="loading" striped-rows scrollable>
        <template #empty>No se pudieron cargar los módulos.</template>
        <Column field="name" header="Módulo" />
        <Column field="path" header="Destino" />
        <Column header="Estado"
          ><template #body="{ data }">{{ data.active ? 'Activo' : 'Inactivo' }}</template></Column
        >
        <Column header="Acciones"
          ><template #body="{ data }"
            ><Button
              label="Editar"
              icon="pi pi-pencil"
              outlined
              size="small"
              @click="draft = { ...data }" /></template
        ></Column>
      </DataTable>
    </section>

    <section class="panel" aria-labelledby="user-access">
      <h2 id="user-access" class="text-xl font-semibold mb-4">Accesos por usuario</h2>
      <label for="module-user" class="grid gap-2"
        >Usuario
        <Select
          v-model="selectedUser"
          input-id="module-user"
          :options="users"
          option-label="label"
          filter
          placeholder="Busca por usuario, correo o ID"
          :disabled="saving || savingModule"
          :loading="loadingUser"
          @filter="filterUsers"
          @change="loadAccess"
        />
      </label>
      <div v-if="loadedUser" class="grid gap-4 mt-6">
        <p class="font-medium">{{ loadedUser.username }} · {{ loadedUser.email }}</p>
        <label
          v-for="module in assignedModules"
          :key="module.id_modules"
          :for="`access-${module.code}`"
          class="module-option"
        >
          <Checkbox
            v-model="selectedModules"
            :input-id="`access-${module.code}`"
            :value="module.id_modules"
            :disabled="saving"
          />
          <span
            ><span class="font-medium">{{ module.name }}</span
            ><small v-if="!module.active" class="block muted">Módulo desactivado</small></span
          >
        </label>
        <p class="muted">
          Los módulos desactivados bloquean el ingreso aunque estén asignados. Administración
          requiere además el permiso admin.
        </p>
        <div>
          <Button
            label="Guardar accesos"
            icon="pi pi-check"
            :loading="saving"
            :disabled="loadingUser"
            @click="saveAccess"
          />
        </div>
      </div>
      <p v-else class="muted mt-4">Selecciona un usuario para consultar y modificar sus accesos.</p>
    </section>

    <Dialog
      :visible="!!draft"
      header="Editar módulo"
      modal
      :draggable="false"
      :closable="!savingModule"
      :style="{ width: '30rem', maxWidth: 'calc(100% - 2rem)' }"
      @update:visible="draft = null"
    >
      <form v-if="draft" class="grid gap-5" @submit.prevent="saveModule">
        <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
        <label for="module-name" class="grid gap-2"
          >Nombre<InputText
            id="module-name"
            v-model="draft.name"
            required
            maxlength="100"
            :disabled="savingModule"
        /></label>
        <label for="module-active" class="flex items-center gap-3"
          ><ToggleSwitch
            v-model="draft.active"
            input-id="module-active"
            :disabled="savingModule || draft.code === 'admin'"
          />Módulo activo</label
        >
        <p v-if="draft.code === 'admin'" class="muted">
          Administración permanece activa para gestionar los accesos.
        </p>
        <Button type="submit" label="Guardar módulo" :loading="savingModule" />
      </form>
    </Dialog>
  </main>
</template>

<style scoped>
.modules-page {
  max-width: 72rem;
  margin: 0 auto;
  min-height: 100vh;
  padding: clamp(1rem, 4vw, 3rem);
  display: grid;
  align-content: start;
  gap: 1.5rem;
  color: var(--p-text-color);
}
.panel {
  padding: clamp(1rem, 3vw, 1.75rem);
  border: 1px solid var(--p-content-border-color);
  border-radius: 1rem;
  background: var(--p-content-background);
}
.muted {
  color: var(--p-text-muted-color);
  line-height: 1.5;
}
.module-option {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  border: 1px solid var(--p-content-border-color);
  border-radius: 0.75rem;
  cursor: pointer;
}
</style>
