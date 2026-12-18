// Only the original 512px mark is kept in Git. Generate iOS and manifest sizes before Vite starts.
import { PNG } from 'pngjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const master = PNG.sync.read(readFileSync('public/icon-512.png'))
if (master.width !== 512 || master.height !== 512)
  throw new Error('Expected a 512px square app icon')

// Average each output pixel's footprint so gold lines survive at home-screen size.
function icon(size) {
  const png = new PNG({ width: size, height: size })
  const scale = master.width / size
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const left = x * scale,
        top = y * scale,
        right = (x + 1) * scale,
        bottom = (y + 1) * scale
      const rgb = [0, 0, 0]
      for (let j = Math.floor(top); j < bottom; j++) {
        const height = Math.min(j + 1, bottom) - Math.max(j, top)
        for (let i = Math.floor(left); i < right; i++) {
          const width = Math.min(i + 1, right) - Math.max(i, left)
          const weight = (width * height) / (scale * scale)
          const from = 4 * (j * master.width + i)
          for (let c = 0; c < 3; c++) rgb[c] += master.data[from + c] * weight
        }
      }
      const to = 4 * (y * size + x)
      for (let c = 0; c < 3; c++) png.data[to + c] = Math.round(rgb[c])
      png.data[to + 3] = 255
    }
  }
  return png
}
const save = (path, image) =>
  writeFileSync(
    'public/' + path + '.png',
    PNG.sync.write(image, { colorType: 2, filterType: 0, deflateStrategy: 0, deflateLevel: 9 }),
  )
save('icon-192', icon(192))
save('apple-touch-icon', icon(180))
save('maskable-512', master)
mkdirSync('public/launch', { recursive: true })
const devices = [
  '320x568@2',
  '375x667@2',
  '375x812@2',
  '375x812@3',
  '390x844@3',
  '393x852@3',
  '402x874@3',
  '414x736@3',
  '414x896@2',
  '414x896@3',
  '420x912@3',
  '428x926@3',
  '430x932@3',
  '440x956@3',
]
for (const device of devices) {
  const [x, y, k] = device.split(/[x@]/).map(Number)
  const mark = icon(136 * k)
  for (const [w, h] of [
    [x, y],
    [y, x],
  ]) {
    const screen = new PNG({ width: w * k, height: h * k })
    screen.data.fill(master.data.subarray(0, 4))
    mark.bitblt(
      screen,
      0,
      0,
      mark.width,
      mark.height,
      Math.floor((w * k - mark.width) / 2),
      Math.floor((h * k - mark.height) / 2),
    )
    save('launch/' + w + 'x' + h + '@' + k, screen)
  }
}
