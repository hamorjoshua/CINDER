// Match the integer-seeded Python 3.12 simulator for unsigned 32-bit game numbers.
// Reconstructing the short stream from its offset keeps phone saves small.
export type Stream = { seed: number; offset: number }
function generator(seed: number) {
  const data = new Uint32Array(624)
  data[0] = 19650218
  const mix = (i: number, factor: number) => Math.imul(data[i - 1]! ^ (data[i - 1]! >>> 30), factor)
  for (let i = 1; i < 624; i++) data[i] = mix(i, 1812433253) + i
  let cursor = 1
  for (let j = 0; j < 1247; j++) {
    const first = j < 624
    data[cursor] =
      (data[cursor]! ^ mix(cursor, first ? 1664525 : 1566083941)) + (first ? seed : -cursor)
    if (++cursor === 624) {
      data[0] = data[623]!
      cursor = 1
    }
  }
  data[0] = 0x80000000
  cursor = 624
  return () => {
    if (cursor === 624) {
      for (let i = 0; i < 624; i++) {
        const x = (data[i]! & 0x80000000) | (data[(i + 1) % 624]! & 0x7fffffff)
        data[i] = data[(i + 397) % 624]! ^ (x >>> 1) ^ (x & 1 ? 0x9908b0df : 0)
      }
      cursor = 0
    }
    let y = data[cursor++]!
    y ^= y >>> 11
    y ^= (y << 7) & 0x9d2c5680
    y ^= (y << 15) & 0xefc60000
    return (y ^ (y >>> 18)) >>> 0
  }
}
export function shuffle<T>(cards: T[], rng: Stream) {
  const next = generator(rng.seed)
  for (let i = 0; i < rng.offset; i++) next()
  for (let n = cards.length; n > 1; n--) {
    let j
    do {
      j = next() >>> Math.clz32(n)
      rng.offset++
    } while (j >= n)
    ;[cards[n - 1], cards[j]] = [cards[j]!, cards[n - 1]!]
  }
}
export type Base = {
  rng: Stream
  mode: string
  lock: number
  log: string[]
  result: string
  won: boolean
}
export function base(seed: number, mode: string): Base {
  return { rng: { seed: seed >>> 0, offset: 0 }, mode, lock: 0, log: [], result: '', won: false }
}
export function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error(why)
}
export function toggle(items: string[], id: string, max: number) {
  const i = items.indexOf(id)
  if (i !== -1) items.splice(i, 1)
  else {
    check(items.length < max, 'Remove a selection first.')
    items.push(id)
  }
}
