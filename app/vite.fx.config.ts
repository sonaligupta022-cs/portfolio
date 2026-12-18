import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Builds the motion layer for the live static site (../index.html):
// one entry, assets/fx/fx.js, loaded with a single <script type="module">.
export default defineConfig({
  plugins: [react()],
  publicDir: false,
  base: '/assets/fx/',
  build: {
    outDir: '../assets/fx',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: 'fx/main.ts',
      output: { entryFileNames: 'fx.js', chunkFileNames: '[name]-[hash].js', assetFileNames: '[name]-[hash][extname]' },
    },
  },
})
