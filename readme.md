# Configuracion MicroServicios

## Instalar Vue

- `pnpm create vue@latest`

## Desarrollo local

Desde `services/microFrontend`, ejecuta cada comando en una terminal distinta:

```sh
pnpm --dir module-login run dev
pnpm --dir module-hv run dev
pnpm --dir module-firma run dev
```

Abre `http://localhost:5173/web/login/` para entrar a los tres módulos. Vite usa
los puertos fijos `5173` (Login), `5174` (HV) y `5175` (Firma). Conserva el
origen de entrada durante la navegación para que el navegador comparta la sesión.
Las APIs siguen pasando por Traefik en `http://localhost:8000`.

Si solo ejecutas un módulo localmente y sirves los otros con Docker, define
`MICROFRONTEND_PEER_TARGET` antes de iniciar Vite. Por ejemplo, en PowerShell:

```powershell
$env:MICROFRONTEND_PEER_TARGET = 'http://localhost:8000'
pnpm --dir module-hv run dev
```

En ese caso abre `http://localhost:5174/web/frontHv/`. Vite sirve HV y enruta
Login y Firma a Traefik en el mismo origen del navegador.

## Contenedor

`docker-compose.yml` incluye este servicio y construye `module-login`, `module-hv` y `module-firma`
en una imagen Nginx. Traefik los sirve por la red interna, sin publicar puertos
al host:

- `http://localhost:8000/web/login/`
- `http://localhost:8000/web/frontHv/`
- `http://localhost:8000/web/frontfirma/`

El acceso se realiza en `module-login`: selecciona Hoja de Vida o Firma
Electrónica e ingresa tus credenciales. Después de autenticar, abre el módulo
seleccionado con su sesión guardada. HV y Firma ya no tienen pantallas de login;
si se abren sin sesión, redirigen al login central con el módulo preseleccionado.
Los tres módulos deben servirse en el mismo origen para compartir el almacenamiento
de sesión. Se conservan claves independientes: `conf_hv` para HV y `conf` para Firma.

Para validar la configuración y construir la imagen desde la raíz del repositorio:

```sh
docker compose config
docker compose build microfrontend
```
