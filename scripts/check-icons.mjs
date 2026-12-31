// Verify the published files, including the relative links used on GitHub Pages.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'

const read = (path) => readFileSync('dist/' + path)
const html = read('index.html').toString()
const worker = read('sw.js').toString()
const manifest = JSON.parse(read('manifest.webmanifest'))
function precached(path) {
  assert(worker.includes(JSON.stringify(path)), `Missing from offline cache: ${path}`)
}

function linked(rel, path) {
  const links = html.match(/<link\b[^>]+>/g) ?? []
  assert(
    links.some((tag) => tag.includes(`rel="${rel}"`) && tag.includes(`href="./${path}"`)),
    `Missing ${rel} link for ${path}`,
  )
  precached(path)
}

function icon(path, width, purpose) {
  const png = PNG.sync.read(read(path))
  assert.equal(png.width, width, path)
  assert.equal(png.height, width, path)
  if (purpose) {
    const info = manifest.icons.find((i) => i.src === './' + path)
    assert.equal(info?.type, 'image/png', path)
    assert.equal(info?.sizes, `${width}x${width}`, path)
    assert.equal(info?.purpose, purpose, path)
  }
  precached(path)
}

linked('manifest', 'manifest.webmanifest')
linked('apple-touch-icon', 'apple-touch-icon.png')
linked('icon', 'icon-192.png')
icon('apple-touch-icon.png', 180)
icon('icon-192.png', 192, 'any')
icon('icon-512.png', 512, 'any')
icon('maskable-512.png', 512, 'maskable')
precached('art/works.webp')

const screens = [
  ...html.matchAll(
    /<link rel="apple-touch-startup-image" href="\.\/(launch\/(\d+)x(\d+)@(\d+)\.png)"/g,
  ),
]
assert(screens.length > 0, 'Missing Apple launch images')
for (const [, path, w, h, scale] of screens) {
  const png = read(path)
  assert.equal(png.readUInt32BE(16), Number(w) * Number(scale), path)
  assert.equal(png.readUInt32BE(20), Number(h) * Number(scale), path)
  precached(path)
}
console.log(`${manifest.name} passed all icon checks with ${screens.length} launch images.`)
