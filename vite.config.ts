import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: 'foundation-content-policy',
      transformIndexHtml(html, context) {
        const enabled = context.server && loadEnv(mode, process.cwd(), 'VITE_').VITE_CUSTOMER_API_ENABLED === 'true'
        return html.replace('__SCRIPT_POLICY__', context.server ? "'self' 'unsafe-inline'" : "'self'")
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
}))
