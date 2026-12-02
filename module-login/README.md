# module-login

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

Los formularios llaman a `/api/node/auth/register`, `/forgot-password` y
`/reset-password` en `api-telemetria-fastify`. Se mantienen `VITE_AUTH_API_URL`
y `VITE_AUTH_TARGET` para configurar el destino. SMTP se configura exclusivamente
en el backend; consulta su README. No se necesitan credenciales SMTP en el frontend.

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
