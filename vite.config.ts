import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ command, mode }) => {
  const customerApiFlag = loadEnv(mode, process.cwd(), 'VITE_').VITE_CUSTOMER_API_ENABLED
  if (command === 'build' && customerApiFlag !== undefined && customerApiFlag !== 'false') {
    throw new Error('Static builds require VITE_CUSTOMER_API_ENABLED=false or unset. Customer APIs are development-only.')
  }
  return {
    plugins: [
      react(),
      {
        name: 'foundation-content-policy',
        transformIndexHtml(html, context) {
          const enabled = context.server && customerApiFlag === 'true'
          return html.replace('__SCRIPT_POLICY__', context.server ? "'self' 'unsafe-inline'" : "'self'")
            .replace('__DEVELOPMENT_CONNECTION__', context.server ? 'ws://localhost:4191' : '')
            .replace('__CUSTOMER_CONNECTION__', enabled ? 'http://localhost:3003' : '')
        },
      },
    ],
    server: {
      host: 'localhost',
      port: 4191,
      strictPort: true,
    },
    preview: {
      host: 'localhost',
      port: 4173,
      strictPort: true,
    },
  }
})
