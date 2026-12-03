import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The backend (dev) runs on port 8000; frontend dev server on 5173.
// We proxy nothing here — the app calls VITE_API_URL directly (default: http://localhost:8000).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
})
