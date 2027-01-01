// Shared by the portable game and the separately built study viewer.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url)
const read = (path) => readFileSync(new URL(path, dist))
const uri = (name, mime) => 'data:' + mime + ';base64,' + read(name).toString('base64')
export const page = read('index.html').toString()
const cssFile = page.match(/href="\.\/(assets\/[^"]+\.css)"/)?.[1]
const jsFile = page.match(/src="\.\/(assets\/[^"]+\.js)"/)?.[1]
assert(cssFile && jsFile, 'Missing built CSS or game script')
export const script = read(jsFile).toString()
export const css = read(cssFile)
  .toString()
  .replace(
    /url\(["']?\.\.\/([\w./-]+\.(webp|woff2))["']?\)/g,
    (_, name, ext) => 'url(' + uri(name, ext === 'webp' ? 'image/webp' : 'font/woff2') + ')',
  )
const licenses = ['dm-sans', 'fraunces']
  .map((name) => read('fonts/' + name + '-license.txt').toString())
  .join('\n')
assert(!/url\((?!data:)/.test(css), 'Unbundled stylesheet asset')

export function embedded(code, extra = '') {
  assert(!/<\/script/i.test(code + licenses) && !/<\/style/i.test(css + extra))
  return `<link rel="icon" href="${uri('icon-192.png', 'image/png')}">
    <style>${css}${extra}</style>
    <script type="text/plain" id="font-licenses">${licenses}</script>
    <script type="module">${code}</script>`
}
