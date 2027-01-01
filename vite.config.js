import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ['overstep-judo-antiques.ngrok-free.dev'],
  },
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        about: 'about/index.html',
        eyeCare: 'eye-care/index.html',
        eyewear: 'eyewear/index.html',
        visioncare: 'visioncare/index.html',
        contact: 'contact/index.html',
        careers: 'careers/index.html',
        statCard: 'stat-card.html',
      },
    },
  },
})
