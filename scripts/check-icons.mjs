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

// The street plates are opaque, lossy WebP. A valid image with the wrong
// aspect ratio can still put the next address in the middle of a tile.
const cssFile = html.match(/href="\.\/(assets\/[^"]+\.css)"/)?.[1]
assert(cssFile, 'Missing game stylesheet')
const css = read(cssFile).toString()
const sheets = [
  ['city ash stock', 1254, 1254],
  ['works homes commerce waterworks vacancies proposals company municipality', 900, 600],
  ['office', 960, 640],
]
for (const [names, width, height] of sheets) {
  for (const name of names.split(' ')) {
    const path = 'art/' + name + '.webp'
    const file = read(path)
    assert.equal(file.toString('ascii', 0, 4), 'RIFF', path)
    assert.equal(file.readUInt32LE(4) + 8, file.length, path)
    assert.equal(file.toString('ascii', 8, 16), 'WEBPVP8 ', path)
    assert.equal(file.readUInt16LE(26) & 0x3fff, width, path)
    assert.equal(file.readUInt16LE(28) & 0x3fff, height, path)
    assert(css.includes('../' + path), 'Missing stylesheet asset ' + path)
    precached(path)
  }
}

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
  // iOS fetches these itself. Caching them would download them again with every update.
  assert(!worker.includes(path), `Launch screen in the offline cache: ${path}`)
}
const artCount = sheets.reduce((sum, [names]) => sum + names.split(' ').length, 0)
console.log(
  `${manifest.name} verified icons, ${screens.length} launch images and ${artCount} offline art sheets.`,
)
