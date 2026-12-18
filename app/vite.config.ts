import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the build works from any folder (e.g. sonaligupta.com/app/).
export default defineConfig({
  base: './',
  plugins: [react()],
  // three.js alone is ~900 kB; it ships in the lazy Scene chunk, not the main bundle.
  build: { chunkSizeWarningLimit: 1000 },
})
