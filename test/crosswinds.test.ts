import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  forecast,
  forecasts,
  ignition,
  initial,
  map,
  needs,
  outlook,
  resume,
  routes,
  schedule,
  step,
  winds,
  type State,
} from '../src/engine/index.ts'
import { decision, replayFrom } from '../src/engine/decisions.ts'
import { aftermath, changes, lossAt, review } from '../src/engine/history.ts'

function issue(s: State, ...orders: string[]) {
  for (const order of orders) {
    const [tool, plot] = order.split(' ')
    step(s, 'tool:' + tool)
    step(s, 'plot:' + plot)
  }
}

function wave(s: State, ...orders: string[]) {
  issue(s, ...orders)
  step(s, 'commit')
}

function outcome(s: State) {
  assert.ok(s.result)
  return [s.won, s.cash, s.insured.length, 25 - s.dead.length]
}

test('Same city, deck, spark counts and wave limits across eight distinct incidents', () => {
  const a = initial(44)
  const b = initial(44, 'standard', 'crosswinds')
  assert.equal(a.season, 'original')
  assert.equal(schedule, forecasts.original)
  assert.deepEqual({ ...b, season: 'original' }, a)
  for (const season of Object.values(forecasts)) {
    assert.equal(season.length, 8)
    for (const [i, [wind, cap, sites]] of season.entries()) {
      const sparks = sites.split(' ')
      assert.ok(wind in winds)
      assert.equal(cap, schedule[i]![1])
      assert.equal(sparks.length, schedule[i]![2].split(' ').length)
      assert.equal(new Set(sparks).size, sparks.length)
      assert.ok(sparks.every((p) => p in map))
      if (season !== schedule) assert.notEqual(sites, schedule[i]![2])
    }
  }
})

test('Protecting uninsured C2 saves emergency water at the cooperage and at B2', () => {
  const s = initial(0, 'standard', 'crosswinds')
  const sales = structuredClone(s)
  const risk = outlook(s)
  assert.deepEqual(s, sales)
  assert.deepEqual(risk.nextNeed, { B2: 2, A1: 1, C3: 2 })
  assert.deepEqual(
    risk.paths.filter((r) => r.to === 'B2'),
    [
      { from: 'B1', to: 'B2', heat: 2 },
      { from: 'C2', to: 'B2', heat: 1 },
    ],
  )
  assert.equal(
    risk.paths.some((r) => r.to === 'D2'),
    false,
  )
  step(s, 'reveal')
  assert.deepEqual(outlook(s).nextNeed, risk.nextNeed)
  const downstream = structuredClone(s)
  issue(s, 'E C2')
  assert.deepEqual(outlook(s).nextNeed, { A1: 1, B2: 1 })
  assert.deepEqual(outlook(s).eased.sort(), ['B2', 'C3'])
  step(s, 'clear')
  assert.deepEqual(outlook(s).nextNeed, risk.nextNeed)
  wave(s, 'E C2')
  assert.deepEqual(outlook(s).paths, []) // second wave is the cap
  wave(s, 'B B2')
  wave(downstream)
  wave(downstream, 'E B2', 'B C3', '$ C3')
  assert.deepEqual(s.insured, downstream.insured)
  assert.deepEqual([s.cash, downstream.cash], [10, 8])
  const past = aftermath(s, s.history[0]!)
  assert.deepEqual(past.shields, [
    { from: 'C2', to: 'C3', water: 2 },
    { from: 'C2', to: 'B2', water: 1 },
  ])
  assert.ok(!past.paths.some((r) => r.from === 'C2'))
})

test('A save can face heat again. A demolition stops it, including at the avenue crossing', () => {
  const s = initial(7, 'standard', 'crosswinds')
  step(s, 'reveal')
  // Simultaneous targets at the only crossing. The saved terrace still
  // receives heat in wave two, while a demolished cooperage sends none.
  s.round = 7
  s.heat = { C3: 2, D3: 2 }
  s.crews = ['B', 'X']
  issue(s, 'B D3')
  assert.deepEqual(outlook(s).nextNeed, { C2: 1, C4: 1, D3: 1 })
  issue(s, 'X C3')
  assert.equal(outlook(s).claims, 3)
  assert.deepEqual(outlook(s).paths, [])
  assert.deepEqual(outlook(s).nextNeed, {})
  assert.deepEqual(
    routes(['C4'], 'East')
      .map((p) => p.to)
      .sort(),
    ['C3', 'C5'],
  )
})

test('Deal 16 offers higher reserves or three extra buildings with the same two units', () => {
  const company = decision('16')
  assert.deepEqual(company.hand, ['A2', 'B2', 'D3'])
  assert.deepEqual(company.crews, [])
  assert.deepEqual([company.cash, company.insured.length, 25 - company.dead.length], [16, 13, 19])
  const city = resume(JSON.parse(JSON.stringify(company)))
  const stopped = [{ from: 'E5', to: 'D5', heat: 2 }]
  assert.deepEqual(outlook(city).stops, stopped)
  wave(company, '$ E5')
  assert.deepEqual(needs(company.heat), { B4: 2, A5: 1, C3: 1, C5: 1 })
  wave(company, '$ C3')
  wave(company)
  assert.deepEqual(outcome(company), [true, 10, 13, 13])
  issue(city, '$ C4', '$ C4')
  assert.deepEqual(outlook(city).nextNeed, { A5: 1 })
  assert.equal(outlook(city).claims, 9)
  assert.deepEqual(outlook(city).payouts, { E5: 9 })
  step(city, 'commit')
  wave(city)
  assert.deepEqual(outcome(city), [true, 1, 12, 16])
  assert.equal(city.water, company.water)
  assert.deepEqual(lossAt(city, 'A3'), { round: 7, wave: 1, demolished: true })
  assert.deepEqual(aftermath(city, city.history[7]!).blocked, ['A3'])
  assert.deepEqual(aftermath(city, city.history[7]!).stops, [
    ...stopped,
    { from: 'A5', to: 'A4', heat: 1 },
  ])
  assert.ok(!aftermath(company, company.history[7]!).stops.some((r) => r.from === 'E5'))
  assert.ok(!review(city, 6).dead.includes('A3'))
  assert.ok(review(city, 7).dead.includes('A3'))
  assert.ok(!review(company, 7).dead.includes('C4'))
  assert.equal(lossAt(review(company, 6), 'C4'), undefined)
  assert.throws(() => step(review(city, 6), 'next'), /ended/)
})

test('Deal 58 reverses the benefit of a round-seven rescue on the same final draw', () => {
  const save = decision('58')
  const clear = structuredClone(save)
  assert.deepEqual(ignition(save), { C4: 2 })
  wave(save, 'B C4', 'H C4')
  wave(clear, 'X C4')
  for (const s of [save, clear]) {
    assert.equal(s.cash, 6)
    step(s, 'next')
    step(s, 'reveal')
    assert.deepEqual(s.hand, ['S', 'E5', 'D2', 'B2'])
    wave(s, '$ E5')
  }
  assert.equal(save.heat.B4, 3)
  assert.equal(clear.heat.B4, 1)
  wave(save, '$ C3')
  assert.deepEqual(outlook(save).payouts, { B3: 3 })
  issue(save, 'S B3')
  assert.deepEqual(outlook(save).payouts, { B3: 1 })
  step(save, 'commit')
  wave(clear)
  assert.deepEqual(outcome(save), [false, 6, 11, 11])
  assert.deepEqual(outcome(clear), [true, 10, 12, 14])
  const burned = aftermath(save, save.history[7]!)
  assert.ok(burned.paths.some((r) => r.from === 'C4' && r.to === 'B4'))
  assert.ok(aftermath(clear, clear.history[7]!).blocked.includes('C4'))
})

test('Original deal 129 still turns on letting the fire reach C5 before the north wind', () => {
  const published = decision('129')
  const dispatch = structuredClone(published)
  assert.equal(published.season, 'original')
  assert.deepEqual(published.hand, ['E5', 'D4', 'H', 'D1'])
  wave(published)
  wave(published, 'H A3', '$ E5')
  wave(published)
  wave(published)
  wave(dispatch, '$ A4', '$ A4')
  wave(dispatch, 'H E5')
  for (const s of [published, dispatch]) {
    step(s, 'next')
    step(s, 'reveal')
    assert.deepEqual(s.hand, ['D2', 'B1', 'E1'])
  }
  assert.equal(published.heat.C5, undefined)
  assert.equal(dispatch.heat.C5, 2)
  wave(published, '$ E5')
  wave(published, '$ B1')
  wave(dispatch, '$ A5', '$ E5')
  wave(dispatch)
  wave(dispatch)
  wave(dispatch)
  assert.deepEqual(outcome(published), [true, 14, 12, 15])
  assert.deepEqual(outcome(dispatch), [false, 3, 11, 15])
})

test('Old v1 saves and undo frames resume on Original without fabricating lost rounds', () => {
  const old = (s: State) => {
    const data = JSON.parse(JSON.stringify(s))
    delete data.season
    delete data.history
    return resume(data)
  }
  const saved = initial(129)
  step(saved, 'sell:B1')
  const undo = old(saved)
  assert.equal(undo.season, 'original')
  assert.deepEqual(forecast(undo), schedule[0])
  step(saved, 'reveal')
  wave(saved, 'B E1')
  const restored = old(saved)
  assert.deepEqual(outlook(restored), outlook(saved))
  wave(restored, 'S C3')
  assert.equal(restored.history[0]!.partial, true)
  assert.deepEqual(
    restored.history[0]!.waves.map((w) => w.wave),
    [2],
  )
  assert.deepEqual(aftermath(restored, restored.history[0]!).blocked, [])
  const office = old(restored)
  step(office, 'buy:I')
  step(office, 'next')
  assert.deepEqual(office.history, [])
  assert.deepEqual(forecast(office), schedule[1])
})

test('A finished deal can branch at sales and compare only the rounds played again', () => {
  const company = decision('16')
  assert.throws(() => replayFrom(company, 8), /complete/)
  wave(company, '$ E5')
  wave(company, '$ C3')
  wave(company)
  const final = structuredClone(company)
  const city = replayFrom(company, 8)
  assert.deepEqual(city.sales, ['A2'])
  assert.deepEqual(city.history, company.history.slice(0, 7))
  step(city, 'reveal')
  assert.deepEqual(city.hand, ['A2', 'B2', 'D3'])
  assert.equal(changes(city), undefined)
  wave(city, '$ C4', '$ C4')
  wave(city)
  assert.deepEqual(outcome(city), [true, 1, 12, 16])
  assert.deepEqual(changes(city)?.gained, ['B3', 'B4', 'C4', 'C5'])
  assert.deepEqual(changes(city)?.lost, ['E5'])
  assert.equal(changes(review(city, 7)), undefined)
  assert.deepEqual(company, final)

  // Selling the yard instead earns £1 more today but exposes an £8 claim.
  const yard = replayFrom(city, 8)
  step(yard, 'sell:A2')
  step(yard, 'sell:C4')
  step(yard, 'reveal')
  assert.deepEqual(yard.hand, ['C4', 'B2', 'D3'])
  const keep = structuredClone(yard)
  wave(yard, '$ E5')
  wave(yard, '$ C3')
  wave(yard)
  wave(keep, '$ C4', '$ C4')
  wave(keep)
  assert.deepEqual(outcome(yard), [true, 3, 12, 13])
  assert.deepEqual(outcome(keep), [true, 2, 12, 16])
  assert.equal(changes(yard)?.prior.cash, 1)
  assert.deepEqual(changes(keep)?.gained, [])
  assert.deepEqual(changes(keep)?.lost, [])
})

test('The fourth wave can cross Grand Avenue and return to the saved yard', () => {
  const recorded = decision('16')
  wave(recorded, '$ C4', '$ C4')
  wave(recorded)
  const s = replayFrom(recorded, 7)
  step(s, 'reveal')
  assert.deepEqual(s.hand, ['E2', 'C1', 'X', 'E', 'D1'])
  wave(s, 'E C4') // Keep the demolition card. A3 burns.
  assert.deepEqual(outlook(s).need, { B3: 2 })
  wave(s)
  assert.deepEqual(outlook(s).need, { C3: 2 })
  wave(s)
  assert.deepEqual(outlook(s).need, { D3: 1, C4: 1 })
  assert.deepEqual(outlook(s).nextNeed, {})
  wave(s, '$ D3')
  const record = aftermath(s, s.history[6]!)
  assert.ok(record.saved.includes('C4') && record.fallen.includes('C4'))
  assert.deepEqual(lossAt(s, 'C4'), { round: 7, wave: 4, demolished: false })
  assert.ok(record.paths.some((r) => r.from === 'C3' && r.to === 'D3' && r.heat === 2))
  assert.ok(s.insured.includes('D3'))
  step(s, 'next')
  assert.equal(ignition(s).C4, undefined)
})
