// Optional local study artifact. No orders or study assets enter the installed game.
import assert from 'node:assert/strict'
import { createReadStream, readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import { embedded } from '../inline.mjs'
import { flags, replay } from './model.ts'

const [output, ...files] = process.argv.slice(2)
assert(
  output?.endsWith('.html') && files.length,
  'Use npm run atlas -- Atlas.html orders.jsonl [more.jsonl]',
)
const size = 100
let first
const blocks = [],
  group = [],
  index = []
function flush() {
  if (!group.length) return
  blocks.push(gzipSync(JSON.stringify(group)).toString('base64'))
  group.length = 0
}
for (const path of files) {
  const stream = createInterface({ input: createReadStream(path), crlfDelay: Infinity })
  for await (const line of stream) {
    if (!line.trim()) continue
    const deal = JSON.parse(line)
    first ??= deal.seed
    assert(
      Number.isSafeInteger(deal.seed) &&
        deal.seed >= 0 &&
        deal.seed < 2 ** 32 &&
        deal.seed === first + index.length,
      'Use consecutive deals in ascending order',
    )
    index.push(flags(replay(deal)))
    group.push(deal)
    if (group.length === size) flush()
  }
}
flush()
assert(index.length, 'No paired orders to replay')
const local = (file) => new URL(file, import.meta.url)
const read = (file) => readFileSync(local(file), 'utf8')
const viewer = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    target: 'es2022',
    write: false,
    lib: { entry: fileURLToPath(local('viewer.ts')), formats: ['es'] },
  },
})
const [{ code }] = (Array.isArray(viewer) ? viewer[0] : viewer).output
const page = read('page.html')
  .replace('<!-- appearance -->', () => embedded(code, read('style.css')))
  .replace('<!-- archive -->', () => JSON.stringify({ first, size, index, blocks }))
writeFileSync(output, page)
console.log('Wrote ' + output + ' with ' + index.length + ' matched pairs from deal ' + first + '.')
