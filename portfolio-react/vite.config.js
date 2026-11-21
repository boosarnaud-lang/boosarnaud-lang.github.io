import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import inlineBoot from './vite/inline-boot.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), inlineBoot()],
  build: {
    outDir: '../docs',
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.js'],
    include: ['src/**/*.test.{js,jsx}', 'scripts/**/*.test.mjs', 'vite/**/*.test.js', 'test/**/*.test.mjs'],
    restoreMocks: true,
    unstubGlobals: true,
  },
})
