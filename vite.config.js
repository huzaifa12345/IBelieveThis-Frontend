import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { deferMainStylesheets } from './scripts/deferMainCss.mjs'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = (env.VITE_API_URL || 'http://localhost:3002/api').replace(/\/api\/?$/, '')

  return {
    plugins: [
      react(),
      {
        name: 'lcp-head-order',
        transformIndexHtml: {
          order: 'post',
          handler(html) {
            // Prefer stylesheet before module JS so CSS isn't starved behind a 300KB+ chunk
            const ordered = html.replace(
              /(<script type="module"[^>]*><\/script>)\s*(<link rel="stylesheet"[^>]*>)/i,
              '$2\n    $1'
            );
            // Production HTML only: hashed /assets/*.css. Dev has no such link.
            return deferMainStylesheets(ordered);
          },
        },
      },
    ],
    server: {
      proxy: {
        // Live DB-driven sitemap during local development
        '/sitemap.xml': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
