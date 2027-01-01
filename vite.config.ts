import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'
export default defineConfig({
  plugins: [
    frame({
      name: 'Cinder',
      shortName: 'Cinder',
      description: 'Insure a growing city, then steer the fires that threaten it.',
      bar: '#192d39',
      paper: '#f5ead4',
    }),
  ],
})
