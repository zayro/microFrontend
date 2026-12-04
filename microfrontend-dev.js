import process from 'node:process'

const modules = {
  login: { base: '/web/login/', port: 5173 },
  hv: { base: '/web/frontHv/', port: 5174 },
  firma: { base: '/web/frontfirma/', port: 5175 },
}

export function microfrontendDev(moduleName) {
  const { base, port } = modules[moduleName]

  return {
    name: 'microfrontend-dev-routing',
    apply: (_config, { command, isPreview }) => command === 'serve' && !isPreview,
    config(config) {
      const peerTarget = process.env.MICROFRONTEND_PEER_TARGET
      const proxy = {}

      // Mantiene el origen del navegador para compartir la sesión entre módulos.
      for (const [name, peer] of Object.entries(modules)) {
        if (name === moduleName) continue
        proxy[peer.base] = {
          target: peerTarget || `http://localhost:${peer.port}`,
          changeOrigin: true,
          ws: true,
        }
      }

      return { base, server: { port: config.server?.port ?? port, strictPort: true, proxy } }
    },
    configureServer(server) {
      const moduleRoots = new Set(Object.values(modules).map(({ base }) => base.slice(0, -1)))

      server.middlewares.use((req, res, next) => {
        const url = req.url || '/'
        const [pathname] = url.split('?', 1)
        if (!moduleRoots.has(pathname)) return next()

        res.writeHead(302, { Location: `${pathname}/${url.slice(pathname.length)}` })
        res.end()
      })
    },
  }
}
