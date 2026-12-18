import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shuffle } from '../src/engine/random.ts'
test('Python shuffle order survives JSON resume', () => {
  for (const [seed, a, b] of [
    [0, 'CTFPVGDN', 'EABFCD'],
    [22, 'NDFGCVTP', 'EBDACF'],
    [4294967295, 'VNDPFCTG', 'AFBECD'],
  ] as const) {
    const rng = { seed, offset: 0 },
      cards = [...'VTPGCFND'],
      next = [...'ABCDEF']
    shuffle(cards, rng)
    shuffle(next, JSON.parse(JSON.stringify(rng)))
    assert.equal(cards.join(''), a)
    assert.equal(next.join(''), b)
  }
})
