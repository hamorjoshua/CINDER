// Make a self-contained copy for local play from the tested Vite build.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { page, script, css, embedded } from './inline.mjs'

const output = process.argv[2] || 'dist/Cinder.html'
const html = page
  .replace(/^\s*<link [^>]*>/gm, '')
  .replace(/<script [^>]+src="[^"]+"[^>]*><\/script>/, () => embedded(script))
assert(html.includes(script) && html.includes(css), 'The built page layout has changed')
writeFileSync(output, html)
console.log('Wrote ' + output)
