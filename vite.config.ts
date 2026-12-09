import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative assets: works under /<repo>/ on GitHub Pages and at root.
  base: './',
  plugins: [react()],
})
