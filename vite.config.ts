import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// Content Security Policy for the published site. GitHub Pages can't send
// security headers, so it goes in a <meta> tag (which can't cover framing:
// see NotFramed.tsx). It limits where code, styles, fonts and data may come
// from, so an injected script couldn't load code or send the CRM sign-in to
// another server. Build only: the dev server needs inline scripts.
function contentSecurityPolicy(supabaseUrl: string | undefined): Plugin {
  const supabase = supabaseUrl ? new URL(supabaseUrl) : null
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    // React's style={...} attributes need 'unsafe-inline' for styles (not scripts).
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    // Live updates use a WebSocket to the same server: wss:// for https://.
    `connect-src 'self' https://api.frankfurter.dev${supabase ? ` ${supabase.origin} ${supabase.protocol === 'https:' ? 'wss' : 'ws'}://${supabase.host}` : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    'upgrade-insecure-requests',
  ].join('; ')
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' }],
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  return {
    base: '/',
    plugins: [react(), tailwindcss(), contentSecurityPolicy(env.VITE_SUPABASE_URL)],
  }
})
