import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    // The footer's "Last updated": the day this build was made.
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
  },
})
