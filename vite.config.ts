import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Vite only builds index.html unless every page is listed.
  build: { rollupOptions: { input: ['index.html', 'presenter.html'] } },
  test: { include: ['src/**/*.test.ts'] },
})
