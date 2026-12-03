import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/ai-fullstack-handbook/',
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
