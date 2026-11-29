import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Inside Docker on Windows/macOS the bind mount does not send file change
    // events, so hot reload only works by polling the files.
    watch: { usePolling: true, interval: 300 },
  },
})
