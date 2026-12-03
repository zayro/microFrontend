<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import Button from 'primevue/button'
import Message from 'primevue/message'
import Paginator from 'primevue/paginator'
import { authAdminApi } from '@/api/apiAuthAdmin'

const props = defineProps({ resource: { type: String, default: null } })
const emit = defineEmits(['close'])
const definitions = {
  roles: {
    title: 'Roles',
    keys: ['id_users_roles'],
    columns: [
      { field: 'id_users_roles', label: 'ID' },
      { field: 'name', label: 'Nombre' },
      { field: 'permission', label: 'Permisos' },
    ],
  },
  validations: {
    title: 'Validaciones de usuarios',
    keys: ['id_users_validation', 'id_users_roles', 'id_users'],
    columns: [
      { field: 'username', label: 'Usuario' },
      { field: 'id_users_roles', label: 'Rol' },
      { field: 'status', label: 'Estado' },
      { field: 'verified', label: 'Verificación' },
    ],
  },
  information: {
    title: 'Información de usuarios',
    keys: ['id_users_information', 'id_users'],
    columns: [
      { field: 'username', label: 'Usuario' },
      { field: 'first_name', label: 'Primer nombre' },
      { field: 'first_surname', label: 'Primer apellido' },
      { field: 'phone', label: 'Teléfono' },
    ],
  },
}
const definition = computed(() => definitions[props.resource])
const rows = ref([])
const total = ref(0)
const search = ref('')
const offset = ref(0)
const loading = ref(false)
const saving = ref(false)
const readingImage = ref(false)
const error = ref('')
const success = ref('')
const editing = ref(false)
const originalKeys = ref(null)
const form = reactive({})
const options = reactive({ roles: [], companies: [], users: [] })
const currentUser = ref(null)
const userOptions = computed(() => {
  const users = [...options.users]
  if (currentUser.value && !users.some((user) => user.id_users === currentUser.value.id_users))
    users.unshift(currentUser.value)
  return users.map((user) => ({
    ...user,
    label: `${user.id_users} · ${user.username} · ${user.email}`,
  }))
})
const nameFields = [
  { field: 'first_name', label: 'Primer nombre' },
  { field: 'second_name', label: 'Segundo nombre' },
  { field: 'first_surname', label: 'Primer apellido' },
  { field: 'second_surname', label: 'Segundo apellido' },
]
const statuses = [
  { label: 'Habilitado', value: 1 },
  { label: 'Deshabilitado', value: 0 },
]
const verifications = [
  { label: 'Verificado', value: 1 },
  { label: 'Sin verificar', value: 0 },
  { label: 'Sin definir', value: null },
]
let generation = 0
let userSearch = 0
let userTimer
let imageReader

async function load() {
  const requestId = ++generation
  loading.value = true
  error.value = ''
  try {
    const data = await authAdminApi.list(props.resource, search.value.trim(), offset.value)
    if (requestId !== generation) return
    rows.value = data.rows
    total.value = data.total
  } catch (err) {
    if (requestId === generation) error.value = err.message
  } finally {
    if (requestId === generation) loading.value = false
  }
}

async function findUsers(q = '') {
  const requestId = ++userSearch
  try {
    const data = await authAdminApi.users(q)
    if (requestId === userSearch) options.users = data.rows
  } catch (err) {
    if (requestId === userSearch) error.value = err.message
  }
}

function filterUsers(event) {
  window.clearTimeout(userTimer)
  userTimer = window.setTimeout(() => findUsers(event.value), 300)
}

function searchRecords() {
  offset.value = 0
  void load()
}

function changePage(event) {
  offset.value = event.first
  void load()
}

function cancelEdit() {
  imageReader?.abort()
  readingImage.value = false
  editing.value = false
  error.value = ''
}

watch(
  () => props.resource,
  async (resource) => {
    generation++
    userSearch++
    window.clearTimeout(userTimer)
    imageReader?.abort()
    readingImage.value = false
    rows.value = []
    total.value = 0
    search.value = ''
    offset.value = 0
    editing.value = false
    success.value = ''
    error.value = ''
    if (!resource) return
    const current = resource
    await load()
    if (props.resource !== current) return
    try {
      const data = await authAdminApi.options()
      if (props.resource !== current) return
      options.roles = data.roles
      options.companies = data.companies
      await findUsers()
    } catch (err) {
      if (props.resource === current) error.value = err.message
    }
  },
  { immediate: true },
)

function edit(row = null) {
  imageReader?.abort()
  readingImage.value = false
  for (const key of Object.keys(form)) delete form[key]
  originalKeys.value = row ? definition.value.keys.map((key) => row[key]) : null
  currentUser.value = row?.id_users
    ? { id_users: row.id_users, username: row.username, email: row.email }
    : null
  if (props.resource === 'roles')
    Object.assign(form, { name: row?.name ?? '', permission: row?.permission ?? null })
  else if (props.resource === 'validations')
    Object.assign(form, {
      id_users: row?.id_users ?? null,
      id_users_roles: row?.id_users_roles ?? null,
      status: row?.status ?? 0,
      verified: row ? row.verified : 0,
    })
  else
    Object.assign(form, {
      id_users: row?.id_users ?? null,
      first_name: row?.first_name ?? null,
      second_name: row?.second_name ?? null,
      first_surname: row?.first_surname ?? null,
      second_surname: row?.second_surname ?? null,
      phone: row?.phone ?? null,
      id_company: row?.id_company ?? null,
    })
  error.value = ''
  success.value = ''
  editing.value = true
}

function selectImage(event) {
  const file = event.target.files?.[0]
  if (!file) return
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 256 * 1024) {
    error.value = 'Selecciona una imagen PNG, JPG o WebP de hasta 256 KB.'
    event.target.value = ''
    return
  }
  const reader = new FileReader()
  imageReader?.abort()
  imageReader = reader
  readingImage.value = true
  error.value = ''
  reader.onload = () => {
    form.image = String(reader.result).split(',')[1]
    readingImage.value = false
  }
  reader.onerror = () => {
    error.value = 'No se pudo leer la imagen.'
    readingImage.value = false
  }
  reader.readAsDataURL(file)
}

async function save() {
  if (saving.value || readingImage.value) return
  if (
    (props.resource === 'roles' && !form.name?.trim()) ||
    (props.resource !== 'roles' && !form.id_users) ||
    (props.resource === 'validations' && !form.id_users_roles)
  ) {
    error.value = 'Completa los campos obligatorios.'
    return
  }
  const resource = props.resource
  saving.value = true
  error.value = ''
  try {
    const values = { ...form }
    if (resource === 'roles') values.name = values.name.trim()
    await authAdminApi.save(resource, originalKeys.value, values)
    editing.value = false
    success.value = 'Cambios guardados correctamente.'
    await load()
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

function columnValue(row, column) {
  if (column.field === 'id_users_roles' && props.resource === 'validations')
    return (
      options.roles.find((role) => role.id_users_roles === row.id_users_roles)?.name ??
      row.id_users_roles
    )
  if (column.field === 'status') return row.status === 1 ? 'Habilitado' : 'Deshabilitado'
  if (column.field === 'verified')
    return row.verified === 1 ? 'Verificado' : row.verified === 0 ? 'Sin verificar' : 'Sin definir'
  return row[column.field] ?? '—'
}

onBeforeUnmount(() => {
  imageReader?.abort()
  generation++
  userSearch++
  window.clearTimeout(userTimer)
})
</script>

<template>
  <Dialog
    :visible="!!definition"
    :header="definition?.title"
    modal
    :draggable="false"
    :closable="!saving"
    :style="{ width: '64rem', maxWidth: 'calc(100% - 2rem)' }"
    @update:visible="emit('close')"
  >
    <Message v-if="error" severity="error" :closable="false" class="mb-4">{{ error }}</Message>
    <Message v-if="success" severity="success" :closable="false" class="mb-4">{{
      success
    }}</Message>
    <template v-if="!editing">
      <form class="flex flex-wrap gap-2 mb-4" @submit.prevent="searchRecords">
        <InputText
          v-model="search"
          aria-label="Buscar registros"
          :placeholder="
            resource === 'roles' ? 'Buscar por nombre o ID' : 'Buscar por usuario, correo o ID'
          "
          maxlength="255"
          class="flex-1 min-w-48"
        />
        <Button type="submit" label="Buscar" icon="pi pi-search" :loading="loading" />
        <Button
          label="Nuevo registro"
          icon="pi pi-plus"
          severity="secondary"
          :disabled="loading"
          @click="edit()"
        />
      </form>
      <DataTable :value="rows" :loading="loading" scrollable scroll-height="24rem" striped-rows>
        <template #empty>No se encontraron registros.</template>
        <Column v-for="column in definition?.columns" :key="column.field" :header="column.label">
          <template #body="{ data }"
            ><span class="whitespace-pre-wrap break-words">{{
              columnValue(data, column)
            }}</span></template
          >
        </Column>
        <Column header="Acciones">
          <template #body="{ data }"
            ><Button label="Editar" icon="pi pi-pencil" size="small" outlined @click="edit(data)"
          /></template>
        </Column>
      </DataTable>
      <Paginator :first="offset" :rows="20" :total-records="total" @page="changePage" />
    </template>
    <form v-else class="grid gap-4" @submit.prevent="save">
      <p class="text-[var(--p-text-muted-color)]">
        {{ originalKeys ? 'Editar registro' : 'Nuevo registro' }} · {{ definition?.title }}
      </p>
      <template v-if="resource === 'roles'">
        <label class="grid gap-2" for="role-name"
          >Nombre del rol *<InputText
            id="role-name"
            v-model="form.name"
            required
            maxlength="100"
            :disabled="saving"
        /></label>
        <label class="grid gap-2" for="role-permission"
          >Permisos<Textarea
            id="role-permission"
            v-model="form.permission"
            rows="5"
            maxlength="10000"
            placeholder="[admin, user:read, user:write]"
            :disabled="saving"
        /></label>
      </template>
      <template v-else>
        <label class="grid gap-2" for="admin-user"
          >Usuario *
          <Select
            v-model="form.id_users"
            input-id="admin-user"
            :options="userOptions"
            option-label="label"
            option-value="id_users"
            filter
            placeholder="Busca y selecciona un usuario"
            :disabled="saving || !!originalKeys"
            @filter="filterUsers"
          />
        </label>
        <template v-if="resource === 'validations'">
          <label class="grid gap-2" for="admin-role"
            >Rol *<Select
              v-model="form.id_users_roles"
              input-id="admin-role"
              :options="options.roles"
              option-label="name"
              option-value="id_users_roles"
              filter
              :disabled="saving"
          /></label>
          <label class="grid gap-2" for="admin-status"
            >Estado<Select
              v-model="form.status"
              input-id="admin-status"
              :options="statuses"
              option-label="label"
              option-value="value"
              :disabled="saving"
          /></label>
          <label class="grid gap-2" for="admin-verified"
            >Verificación<Select
              v-model="form.verified"
              input-id="admin-verified"
              :options="verifications"
              option-label="label"
              option-value="value"
              :disabled="saving"
          /></label>
        </template>
        <template v-else>
          <label
            v-for="field in nameFields"
            :key="field.field"
            class="grid gap-2"
            :for="`admin-${field.field}`"
            >{{ field.label
            }}<InputText
              :id="`admin-${field.field}`"
              v-model="form[field.field]"
              maxlength="255"
              :disabled="saving"
          /></label>
          <label class="grid gap-2" for="admin-phone"
            >Teléfono<InputNumber
              v-model="form.phone"
              input-id="admin-phone"
              :use-grouping="false"
              :min="0"
              :max="2147483647"
              :max-fraction-digits="0"
              :disabled="saving"
          /></label>
          <label class="grid gap-2" for="admin-company"
            >Empresa<Select
              v-model="form.id_company"
              input-id="admin-company"
              :options="options.companies"
              option-label="name"
              option-value="id"
              filter
              show-clear
              :disabled="saving"
          /></label>
          <label class="grid gap-2" for="admin-image"
            >Imagen (PNG, JPG o WebP, hasta 256 KB)<input
              id="admin-image"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              :disabled="saving"
              @change="selectImage"
          /></label>
          <Button
            v-if="originalKeys || form.image"
            label="Quitar imagen"
            severity="secondary"
            outlined
            :disabled="saving"
            @click="form.image = null"
          />
        </template>
      </template>
      <div class="flex justify-end gap-2 mt-2">
        <Button
          label="Cancelar"
          severity="secondary"
          outlined
          :disabled="saving"
          @click="cancelEdit"
        />
        <Button
          type="submit"
          label="Guardar cambios"
          icon="pi pi-check"
          :loading="saving"
          :disabled="readingImage"
        />
      </div>
    </form>
  </Dialog>
</template>
