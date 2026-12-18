import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initial, step, projection, spread } from '../src/engine/index.ts'
const cases = JSON.parse(readFileSync(new URL('fixtures.json', import.meta.url), 'utf8'))
for (const f of cases)
  test('Python dispatch ' + f.mode + ' deal ' + f.seed, () => {
    let s = initial(f.seed, f.mode)
    for (const round of f.rounds) {
      for (const p of round.sales) step(s, 'sell:' + p)
      step(s, 'reveal')
      assert.deepEqual(s.hand, round.hand)
      for (const w of round.waves) {
        for (const [c, ...targets] of w.moves) {
          for (const p of targets) {
            if (!s.tool) step(s, 'tool:' + c)
            step(s, 'plot:' + p)
          }
        }
        const v = projection(s)
        assert.deepEqual(v.need, w.need)
        assert.equal(v.claims, w.claims)
        assert.deepEqual(v.lost.sort(), w.lost)
        s = JSON.parse(JSON.stringify(s))
        step(s, 'commit')
      }
      if (!s.result) {
        if (round.buy) step(s, 'buy:' + round.buy)
        step(s, 'next')
      }
      if (round.cash != null) assert.equal(s.cash, round.cash)
    }
    assert.equal(s.cash, f.cash)
    assert.deepEqual(s.dead.sort(), f.dead)
    assert.ok(s.result)
    assert.equal(s.won, f.win)
  })
test('The avenue has one crossing and sales cannot chain', () => {
  const s = initial(0)
  step(s, 'sell:A2')
  assert.throws(() => step(s, 'sell:A1'))
  assert.equal(spread(['C3'], ['C3'], 'East').D3, 2)
  assert.equal(spread(['C2'], ['C2'], 'East').D2, undefined)
})

test('Cistern placement needs a target and can be cleared before committing', () => {
  const s = initial(0)
  s.pile.unshift('I')
  step(s, 'reveal')
  step(s, 'tool:I')
  step(s, 'plot:E1')
  assert.throws(() => step(s, 'commit'), /cistern/)
  assert.throws(() => step(s, 'plot:B3'), /neighbor/)
  step(s, 'clear')
  step(s, 'tool:I')
  step(s, 'plot:D1')
  step(s, 'plot:E1')
  assert.equal(projection(s).drops.E1, 1)
  step(s, 'commit')
  assert.equal(s.site, 'D1')
})
test('A cart cannot target the same building twice', () => {
  const s = initial(8)
  s.pile.unshift('W')
  for (const a of ['reveal', 'tool:W', 'plot:E1', 'tool:W']) step(s, a)
  assert.throws(() => step(s, 'plot:E1'), /distinct/)
  step(s, 'plot:B3')
  assert.deepEqual(projection(s).drops, { E1: 1, B3: 1 })
})
