import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The backend (dev) runs on port 8000; frontend dev server on 5173.
// We proxy nothing here — the app calls VITE_API_URL directly (default: http://localhost:8000).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // WSL + /mnt/c: the native file watcher misses edits on the Windows
    // mount (stale dev server). Polling keeps HMR reliable tonight.
    watch: {
      usePolling: true,
      interval: 300,
    },
  },
  test: {
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
    },
  },
})
