import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const pages = process.env.GITHUB_PAGES === 'true'

export default defineConfig({
  base: pages ? '/wiki-golf-daily/' : '/',
  plugins: [react(), tailwindcss()],
})
