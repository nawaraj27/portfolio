import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
// The Step 2 motion proof. It is not part of the published site.
export default defineConfig({ root: import.meta.dirname, base: './', plugins: [react()], build: { outDir: '../dist-proof', emptyOutDir: true } })
