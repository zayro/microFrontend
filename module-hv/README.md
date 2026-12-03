# module-hv

Todas las rutas de HV requieren la sesión `conf_hv` creada por `/web/login/?module=hv`.
Se comprueba el vencimiento local y se valida la firma y el estado de la cuenta en
`/api/fastify/auth/me` antes de navegar o enviar peticiones. No se incluye ningún
secreto JWT en el navegador. El endpoint puede configurarse con `VITE_AUTH_API_URL`,
usando el mismo valor que `module-login`.

La sesión se revisa al recuperar el foco, volver a la pestaña y cada minuto;
al vencer el token o eliminarse la sesión en otra pestaña se redirige al login.
Un error temporal del servidor bloquea la vista y permite reintentar sin borrar el token.
El backend debe seguir autorizando cada operación: la protección de navegación
no sustituye la seguridad de las APIs.

Pruebas de sesión sin dependencias adicionales: `node --test tests/session.test.mjs`.

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd) 
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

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
pnpm run build --base=web/frontHv/
```

### Lint with [ESLint](https://eslint.org/)

```sh
pnpm lint
```
