# module-login

## Volver al login con una sesión vigente

Al abrir `/web/login/`, una sesión guardada de HV, Administración o Firma lleva
a `/web/login/accesos`. Esta pantalla consulta `/auth/me` antes de mostrar los
módulos asignados y vuelve a validar la sesión antes de abrir cualquiera.
Se usa la sesión más reciente, sin combinar permisos de cuentas diferentes.

Un token vencido o rechazado limpia las sesiones y regresa al formulario de acceso.
Los fallos temporales permiten reintentar sin borrar el token. La pantalla revisa
la sesión al recuperar el foco, ante cambios entre pestañas y cada minuto.
**Cerrar sesión / cambiar cuenta** permite volver al formulario voluntariamente.
Las preferencias de tema se conservan al cerrar la sesión.

## Respuestas de acceso y fondo predeterminado

El login muestra mensajes persistentes dentro del formulario para credenciales
incorrectas, acceso denegado, errores de conexión, tiempo agotado y respuestas
inesperadas. Ante un 429 respeta `Retry-After` y muestra la espera restante.
La carga del catálogo de módulos puede reintentarse desde la misma pantalla.
Solo transfiere sesiones con token, usuario y asignación válidos; los fallos de
almacenamiento o navegación también muestran un mensaje controlado.

El fondo predeterminado no contiene imagen ni degradado. En Temas, **Sin fondo**
o **Quitar fondo del módulo** restaura ese estado. Las imágenes elegidas por el
usuario se conservan por módulo en las preferencias del navegador.

## Administración de usuarios

### Módulos y accesos

Desde Bienvenida, **Módulos** abre `/web/login/welcome/modulos?module=admin`.
El catálogo contiene Hoja de Vida, Administración y Firma Electrónica. Permite
editar sus nombres, activar o suspender HV/firma y asignar los módulos por usuario.
Administración permanece activa y no permite retirar el propio acceso desde esta vista.

El selector del login consulta los módulos activos. La API valida la asignación
al iniciar sesión y en `/me?module=hv|firma|admin`. Los accesos directos de las
aplicaciones también realizan esta comprobación; HV la exige además en su API.
El usuario debe conservar su habilitación y verificación en Validaciones.

La migración crea `auth.modules` y `auth.users_modules`. Conserva una sola vez los
accesos previos de cuentas habilitadas; las cuentas nuevas necesitan asignaciones
explícitas. Las revocaciones se conservan al reiniciar los servicios.

En el selector del login, **Administración** abre `/web/login/welcome?module=admin`.
La vista requiere una sesión válida y el permiso `admin`, verificado por el servidor.
La sesión usa `conf_admin`, independiente de HV y firma, y se elimina al cerrar sesión.

Los accesos **Roles**, **Validaciones** e **Información de usuarios** abren modales
con búsqueda, paginación y formularios para crear o editar registros de
`auth.users_roles`, `auth.users_validation` y `auth.users_information`.
Las validaciones permiten asignar roles y cambiar `status` y `verified`.
La información incluye nombres, teléfono, empresa e imagen opcional.

Los formularios usan `/api/fastify/auth/admin` y la misma configuración
`VITE_AUTH_API_URL` del login. Requieren el backend Fastify actualizado.

Validación: `node --test tests/module-session.test.mjs` y `pnpm build`.

## Registro y recuperación

- `/createUser`: crea una cuenta; queda pendiente de habilitación por un administrador.
- `/recoveryPass`: solicita el correo de recuperación y permite cambiar la contraseña desde su enlace.

En Docker las rutas completas son `http://localhost:8000/web/login/createUser`
y `http://localhost:8000/web/login/recoveryPass`. En desarrollo se usa la URL
que imprime Vite, normalmente `http://localhost:5173`.

Los enlaces de la página principal conservan el módulo seleccionado mediante
`?module=hv` o `?module=firma`. Registro y recuperación comparten el fondo y
el estilo de la tarjeta del login, y usan el mismo tema global (color, superficie
y modo claro u oscuro). El enlace para volver también conserva esa selección.

En **Personalizar tema** puedes elegir el fondo del módulo y la imagen sobre el
formulario desde sus galerías, con vista previa inmediata y botones para restaurar
las imágenes predeterminadas. Las preferencias se guardan en este navegador y
se comparten con registro y recuperación, incluso después de recargar la página.

El navegador llama a `/api/fastify/auth` en el mismo origen para iniciar sesión,
registrar cuentas y recuperar contraseñas. `VITE_AUTH_API_URL` permite cambiar
la ruta base y `VITE_AUTH_TARGET` configura el gateway en desarrollo con Vite.
SMTP se configura en el backend de Fastify.

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
pnpm install
```

### Compile and Hot-Reload for Development

```sh
pnpm dev
```

### Compile and Minify for Production

```sh
pnpm build
pnpm run build --base=web/login/
```

### Lint with [ESLint](https://eslint.org/)

```sh
pnpm lint
```

### Theme PrimeVue

```sh
pnpm add primevue @primeuix/themes
```

### Handler tanstack

```sh
pnpm add @tanstack/vue-query
```

docker run -d --hostname my-rabbit --name some-rabbit -p 15672:15672 -p 5672:5672 rabbitmq:3-management
