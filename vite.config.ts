import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: (id: string) => (id.includes('node_modules') ? (id.includes('recharts') || id.includes('d3') ? 'charts' : 'vendor') : undefined),
      },
    },
  },
})
