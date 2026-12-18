import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'
export default defineConfig({
  base: './',
  plugins: [
    frame({
      name: 'Cinder',
      shortName: 'Cinder',
      cachePrefix: 'cinder',
      theme: '#192d39',
      background: '#f5ead4',
      bar: '#192d39',
    }),
  ],
})
