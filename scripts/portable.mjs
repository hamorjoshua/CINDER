// Make a self-contained copy for local play from the tested Vite build.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url)
const read = (path) => readFileSync(new URL(path, dist))
const uri = (name, mime) => 'data:' + mime + ';base64,' + read(name).toString('base64')
const output = process.argv[2] || 'dist/Cinder.html'
const page = read('index.html').toString()
const cssFile = page.match(/href="\.\/(assets\/[^"]+\.css)"/)?.[1]
const jsFile = page.match(/src="\.\/(assets\/[^"]+\.js)"/)?.[1]
assert(cssFile && jsFile, 'Missing built CSS or game script')
const script = read(jsFile).toString()
const css = read(cssFile)
  .toString()
  .replace(
    /url\(["']?\.\.\/([\w./-]+\.(webp|woff2))["']?\)/g,
    (_, name, ext) => 'url(' + uri(name, ext === 'webp' ? 'image/webp' : 'font/woff2') + ')',
  )
const licenses = ['dm-sans', 'fraunces']
  .map((name) => read('fonts/' + name + '-license.txt').toString())
  .join('\n')
assert(!/<\/script/i.test(script + licenses) && !/<\/style/i.test(css))
assert(!/url\((?!data:)/.test(css), 'Unbundled stylesheet asset')
const html = page.replace(/^\s*<link [^>]*>/gm, '').replace(
  /<script [^>]+src="[^"]+"[^>]*><\/script>/,
  () => `<link rel="icon" href="${uri('icon-192.png', 'image/png')}">
    <style>${css}</style>
    <script type="text/plain" id="font-licenses">${licenses}</script>
    <script type="module">${script}</script>`,
)
assert(html.includes(script) && html.includes(css), 'The built page layout has changed')
writeFileSync(output, html)
console.log('Wrote ' + output)
