import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'foundation-content-policy',
      transformIndexHtml(html, context) {
        return html.replace('__SCRIPT_POLICY__', context.server ? "'self' 'unsafe-inline'" : "'self'")
      },
    },
  ],
  server: {
    host: '127.0.0.1',
    port: 4191,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
})
