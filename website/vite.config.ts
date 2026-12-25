import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const isAiStudio = process.env.AI_STUDIO_PREVIEW === '1'

export default defineConfig({
  base: isAiStudio ? '/' : '/ai-fullstack-handbook/',
  ...(isAiStudio ? {
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      hmr: false,
    },
    preview: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
    },
  } : {}),
  define: { 'import.meta.env.VITE_APP_BUILD': JSON.stringify(process.env.GITHUB_SHA?.slice(0, 12) ?? 'local') },
  plugins: [react(), {
    name: 'production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      const policy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'; connect-src 'self' https://api.github.com; object-src 'none'; base-uri 'none'; form-action 'none'"
      return html.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '">')
    },
  }],
  build: { assetsInlineLimit: 0 },
})
