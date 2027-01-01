import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Lets `npm run dev` serve the /api functions, the same way Vercel does.
function devApi() {
  return {
    name: 'dev-api',
    configureServer(server) {
      Object.assign(process.env, loadEnv('development', process.cwd(), 'GROQ_'))
      server.middlewares.use(async (req, res, next) => {
        const match = req.url.match(/^\/api\/(ai|jobs)(\?|$)/)
        if (!match) return next()
        try {
          let body = ''
          for await (const chunk of req) body += chunk
          req.body = body ? JSON.parse(body) : undefined
          res.status = (code) => ((res.statusCode = code), res)
          res.json = (data) => {
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(data))
          }
          const mod = await server.ssrLoadModule(`/api/${match[1]}.js`)
          await mod.default(req, res)
        } catch (error) {
          console.error(error)
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'Server error' }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
})
