import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  step,
  resume,
  outlook,
  projection,
  policyReach,
  confidenceChange,
  saleLimit,
  type State,
} from '../src/engine/index.ts'
import {
  consequence,
  continuation,
  observation,
  opening,
  trialReceipt,
} from '../src/engine/opening.ts'
import { review } from '../src/engine/history.ts'

const run = (s: State, ...actions: string[]) => {
  for (const a of actions) step(s, a)
}
const reload = (s: State): State => resume(JSON.parse(JSON.stringify(s)))
const water = (s: State, ...targets: string[]) => {
  for (const p of targets) run(s, 'tool:$', 'plot:' + p)
}

test('Confidence at the office counts uninsured rescues and losses, independent of solvency', () => {
  const s = initial(0, 'confidence', 'crosswinds')
  assert.equal(s.confidence, 70)
  run(s, 'reveal', 'tool:E', 'plot:C2')
  assert.deepEqual(confidenceChange(s, outlook(s)), {
    before: 70,
    lost: ['B1'],
    saved: ['C2'],
    after: 68,
  })
  run(s, 'commit', 'tool:B', 'plot:B2')
  assert.equal(s.confidence, 70)
  const projected = confidenceChange(s, outlook(s))
  assert.deepEqual(projected.saved, ['C2'])
  assert.deepEqual(projected.lost.sort(), ['A1', 'B1'])
  run(s, 'commit')
  assert.equal(s.confidence, 62)
  assert.equal(s.history[0]!.confidence, 62)
  assert.equal(s.cash, 10)
  assert.equal(saleLimit(s), 2)

  const standard = initial(0, 'standard', 'crosswinds')
  run(standard, 'reveal', 'tool:E', 'plot:C2', 'commit', 'tool:B', 'plot:B2', 'commit')
  assert.equal(standard.confidence, null)
  assert.equal(standard.history[0]!.confidence, undefined)
  assert.deepEqual(standard.dead, s.dead)
  assert.equal(standard.cash, s.cash)
  assert.equal(standard.rng.offset, s.rng.offset)
})

test('A rescue is provisional, repeat rescues count once and demolition counts as a loss', () => {
  const s = initial(0, 'confidence', 'crosswinds')
  step(s, 'reveal')
  const wave = {
    wave: 1,
    moves: [],
    saved: ['C2', 'B1', 'B2'],
    burned: [],
    demo: '',
    paid: 0,
    claims: 0,
  }
  s.history[0]!.waves.push(wave, { ...wave, wave: 2 })
  assert.equal(confidenceChange(s).after, 78)
  const pending = { need: { C2: 1, B1: 1 }, lost: ['C2'] }
  assert.deepEqual(confidenceChange(s, pending), {
    before: 70,
    lost: ['C2'],
    saved: ['B1'],
    after: 68,
  })
  s.history[0]!.waves.push({ ...wave, wave: 3, saved: ['C2'], demo: 'B1', burned: ['B2'] })
  s.dead.push('B1', 'B2')
  assert.deepEqual(confidenceChange(s), { before: 70, lost: ['B1'], saved: ['C2'], after: 68 })
  s.confidence = 1
  assert.equal(confidenceChange(s).after, 0)
  s.confidence = 98
  s.dead = []
  s.history[0]!.waves.pop()
  assert.equal(confidenceChange(s).after, 100)
})

test('Demand falls below 50 and can recover. The sale cap survives a reload', () => {
  const s = initial(0, 'confidence', 'crosswinds')
  s.confidence = 49
  step(s, 'sell:D2')
  assert.throws(() => step(s, 'sell:E4'))
  assert.deepEqual(s.sales, ['D2'])
  const saved = reload(s)
  assert.equal(saleLimit(saved), 1)
  run(saved, 'reveal', 'tool:B', 'plot:B1')
  water(saved, 'B1', 'C2')
  // One bucket at C2 still lets the cottage go. Keeping B1 alone does not restore demand.
  run(saved, 'commit')
  assert.equal(saved.confidence, 49)
  assert.equal(saved.wave, 2)
  assert.equal(saleLimit({ ...s, confidence: 50 }), 2)
  // Decline the sale and save both uninsured properties to restore two slots.
  run(s, 'sell:D2', 'reveal', 'tool:E', 'plot:C2', 'tool:B', 'plot:B1')
  water(s, 'B1')
  run(s, 'commit', 'next')
  assert.equal(s.confidence, 57)
  assert.equal(saleLimit(s), 2)
  run(s, 'sell:D2', 'sell:E4')
  assert.deepEqual(s.sales, ['D2', 'E4'])
})

test('The seasonal pool supports a large early purchase, then carries only what remains', () => {
  const s = initial(0, 'reserve', 'crosswinds')
  step(s, 'reveal')
  water(s, 'B1', 'B1', 'C2', 'C2')
  assert.equal(s.water, 8)
  assert.equal(projection(s).cost, 8)
  run(s, 'clear')
  assert.equal(s.water, 8)
  assert.equal(projection(s).paid, 0)
  water(s, 'B1', 'B1', 'C2', 'C2')
  run(s, 'commit')
  assert.equal(s.cash, 2)
  assert.deepEqual(s.dead, [])
  assert.equal(s.history[0]!.reserve, 4)
  run(s, 'next')
  const next = reload(s)
  assert.equal(next.water, 4)
  assert.equal(next.confidence, null)
  run(next, 'reveal')
  water(next, 'E2', 'E2', 'B4', 'B4')
  assert.throws(() => water(next, 'E2'), /exhausted/)
  assert.equal(projection(next).paid, 4)
  run(next, 'commit')
  assert.ok(next.result)
  assert.equal(next.water, 0)
  assert.equal(review(next, 1).water, 4)
  assert.equal(review(next, 2).water, 0)
})

test('Cash constrains emergency orders separately from supply. Other modes refill as before', () => {
  const s = initial(0, 'reserve', 'crosswinds')
  step(s, 'reveal')
  assert.equal(s.cash, 15)
  water(s, ...Array(7).fill('B1'))
  assert.throws(() => water(s, 'C2'), /exhausted/)
  assert.equal(projection(s).paid, 7)
  for (const [mode, limit] of [
    ['standard', 2],
    ['campaign', 2],
    ['charter', 2],
    ['drought', 1],
  ] as const) {
    const g = initial(3, mode, 'crosswinds')
    run(g, 'reveal', 'tool:E', 'plot:C2', 'tool:B', 'plot:B1')
    water(g, ...Array(limit).fill('B1'))
    assert.throws(() => water(g, 'B1'), /exhausted/)
    step(g, 'commit')
    assert.equal(g.water, 0)
    step(g, 'next')
    assert.equal(g.water, limit)
    assert.equal(g.confidence, null)
    assert.equal(g.history[0]!.reserve, undefined)
  }
})

test('The blind Drought exercise uses legal plays and separates the policy deck from the map', () => {
  const free = opening()
  assert.equal(free.phase, 'sales')
  const fixed = opening(true)
  assert.deepEqual(fixed.hand, ['D2', 'S', 'D3', 'B', 'E1'])
  assert.equal(fixed.water, 1)
  const left = consequence('B1'),
    right = consequence('C2')
  assert.ok(observation(left.history[0]!).match)
  assert.ok(!observation(right.history[0]!).match)
  assert.deepEqual([left.history[0]!.cash, right.history[0]!.cash], [7, 5])
  assert.deepEqual(left.history[1]!.draw, ['D1', 'E4', 'E', 'B2'])
  assert.deepEqual(right.history[1]!.draw, ['D1', 'E4', 'E', 'W', 'C3'])
  assert.deepEqual(left.hand, ['E5', 'D4', 'W', 'X', 'E3'])
  assert.deepEqual(right.hand, ['E5', 'D4', 'X', 'E3'])
  assert.deepEqual(left.heat, { A4: 2, B2: 2, D5: 2 })
  assert.deepEqual(right.heat, { A4: 2, C2: 2, D5: 2 })
  assert.equal(left.rng.offset + right.rng.offset, 0)
  const trial = { first: right.history[0]!, prediction: { spark: 'blocked', cart: '3' } }
  assert.throws(() => trialReceipt({}, left.history[0]!))
  assert.deepEqual(trialReceipt(trial, left.history[0]!), {
    protocol: 'cinder-opening-1',
    free: {
      sales: ['D2'],
      orders: [
        [
          ['B', 'C2'],
          ['$', 'C2'],
        ],
        [['S', 'B2']],
      ],
    },
    fixed: {
      sales: ['D2'],
      orders: [
        [
          ['B', 'B1'],
          ['$', 'B1'],
        ],
        [['S', 'C3']],
      ],
    },
    prediction: { spark: 'blocked', cart: '3' },
  })
  const change = continuation('C2')
  assert.equal(change.phase, 'sales')
  assert.equal(change.round, 3)
  assert.equal(change.rng.seed, 2)
  assert.equal(change.mode, 'drought')
  assert.deepEqual(change.sales, [])
  step(change, 'reveal')
  assert.ok(change.rng.offset > 0)
  assert.deepEqual(change.hand, ['X', 'E3', 'D1', 'C3'])
})

test('Older saves and undo states on the original schedule gain no experimental side effects', () => {
  const s = initial(129, 'standard')
  run(s, 'sell:D2', 'reveal')
  const old: Partial<State> = structuredClone(s)
  for (const key of ['history', 'season', 'confidence', 'winters', 'works', 'plans'] as const)
    delete old[key]
  const g = reload(old as State)
  assert.equal(g.season, 'original')
  assert.equal(g.confidence, null)
  assert.deepEqual(g.works, {})
  assert.deepEqual(g.plans, {})
  assert.deepEqual(g.winters, [])
  assert.equal(g.history[0]!.partial, true)
  assert.deepEqual(g.hand, s.hand)
  assert.deepEqual(outlook(g), outlook(s))
})

test('Drought can strand standing properties. A different round-three sale restores a viable network', () => {
  const write = continuation('C2')
  run(
    write,
    'sell:E5',
    'sell:D4',
    'reveal',
    'tool:X',
    'plot:C2',
    'commit',
    'tool:$',
    'plot:E5',
    'commit',
  )
  const projected = policyReach(write, projection(write).lost)
  assert.deepEqual(projected.isolated, ['A2', 'A5', 'C5'])
  run(write, 'commit')
  assert.deepEqual(policyReach(write), projected)
  assert.equal(projected.standing, 14)
  assert.equal(projected.count, 11)
  assert.equal(write.insured.length, 9)
  const held = continuation('C2')
  run(held, 'reveal', 'tool:X', 'plot:A4', 'commit', 'tool:$', 'plot:C3', 'commit')
  assert.equal(policyReach(held).count, 18)
  assert.deepEqual(policyReach(held).isolated, [])
  const works = { ...write.works, B5: 'square' as const }
  assert.deepEqual(policyReach({ ...write, works }).isolated, ['A2'])
})
