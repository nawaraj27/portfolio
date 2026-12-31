import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// BASE_PATH is the folder the site is served from, such as /nawaraj-portfolio/ on GitHub Pages. Locally it is the root.
export default defineConfig({
  base: `${process.env.BASE_PATH ?? ''}/`.replace(/\/+$/, '/'),
  plugins: [react(), tailwindcss()],
})
