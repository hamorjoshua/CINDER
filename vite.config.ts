import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'
export default defineConfig({
  base: './',
  plugins: [
    frame({
      name: 'Cinder',
      shortName: 'Cinder',
      cachePrefix: 'cinder',
      theme: '#232f39',
      background: '#f4eddb',
      bar: '#232f39',
    }),
  ],
})
