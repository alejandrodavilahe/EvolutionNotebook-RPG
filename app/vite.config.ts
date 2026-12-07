import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base relativa: Electron carga dist/index.html por file://
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true },
})
