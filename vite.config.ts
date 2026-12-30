import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: { main: 'index.html', eye: 'eye-preloader.html' },
    },
  },
})
