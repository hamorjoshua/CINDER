import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  step,
  resume,
  forecast,
  forecasts,
  yearSchedule,
  inspection,
  saleable,
  projects,
  plots,
  kindAt,
  claim,
  rate,
  resistance,
  supply,
  needs,
  winterPreview,
  lots,
  occupied,
  policyReach,
  exposure,
  lotOutlook,
  beginYear,
  planProject,
  outlook,
  type State,
} from '../src/engine/index.ts'
import { firstWinter, replayFrom, exampleCity } from '../src/engine/decisions.ts'
import {
  aftermath,
  review,
  lossAt,
  changes,
  annualAccounts,
  propertyAccount,
} from '../src/engine/history.ts'

const run = (s: State, ...orders: string[]) => {
  for (const a of orders) step(s, a)
}
const reload = (s: State): State => resume(JSON.parse(JSON.stringify(s)))

test('A campaign fixes the three forecasts and has one inspection after each set of eight', () => {
  const s = initial(0, 'campaign', 'original')
  assert.equal(yearSchedule(s), forecasts.crosswinds)
  assert.equal(yearSchedule(s, 9), forecasts.original)
  assert.deepEqual(
    [1, 9, 17].map((round) => inspection({ ...s, round })),
    [10, 11, 12],
  )
  const summer = yearSchedule(s, 24)
  assert.equal(summer.length, 8)
  assert.deepEqual(
    summer.map(([, n]) => n),
    [2, 3, 3, 3, 3, 3, 4, 4],
  )
  for (let round = 1; round <= 24; round++) {
    const [, , sparks] = forecast(s, round)
    assert.ok(sparks.split(' ').every((p) => plots.includes(p)))
  }
  assert.equal(
    new Set(
      Array.from({ length: 24 }, (_, i) => forecast(s, i + 1)[2])
        .join(' ')
        .split(' '),
    ).size,
    25,
  )
  assert.throws(() => step(s, 'begin'))
  assert.throws(() => step(s, 'build:brick'))
})

test('The recorded winter carries the actual account, equipment, deck and oldest contracts', () => {
  const s = firstWinter()
  assert.deepEqual(
    [s.round, s.phase, s.cash, s.dead.length, s.insured.length],
    [8, 'winter', 10, 12, 13],
  )
  const before = structuredClone(s)
  assert.deepEqual(winterPreview(s).expired, ['C3', 'B2', 'D3'])
  assert.ok(s.pile.includes('C3') && s.discard.includes('B2') && s.discard.includes('D3'))
  assert.deepEqual(s, before)
  step(s, 'begin')
  assert.equal(s.round, 9)
  assert.equal(s.phase, 'sales')
  assert.equal(s.cash, before.cash)
  assert.deepEqual(s.rng, before.rng)
  assert.deepEqual(s.shop, before.shop)
  assert.ok(s.pile.includes('R') && !s.shop.includes('R'))
  assert.deepEqual(s.dead, before.dead)
  assert.deepEqual(s.insured, before.insured.slice(3))
  assert.deepEqual(
    s.pile,
    before.pile.filter((c) => c !== 'C3'),
  )
  assert.deepEqual(s.discard, ['A2'])
  assert.equal(s.history.length, 8)
  assert.deepEqual(s.history[7], before.history[7])
  assert.throws(() => step(s, 'begin'))
})

test('Winter edit, cancel, reload and sign charge once and prevent invalid projects', () => {
  let s = firstWinter()
  assert.throws(() => step(s, 'build:brick'), /vacant/)
  step(s, 'plot:E5')
  assert.throws(() => step(s, 'build:square'), /vacant/)
  step(s, 'plot:D5')
  assert.throws(() => step(s, 'build:palace'), /Unknown/)
  step(s, 'build:warehouse')
  assert.equal(winterPreview(s).cost, 3)
  step(s, 'build:vacant')
  assert.equal(winterPreview(s).cost, 0)
  run(s, 'build:warehouse', 'plot:B3', 'build:brick', 'plot:B1')
  assert.throws(() => step(s, 'build:cistern'), /exceeds/)
  assert.equal(s.cash, 10)
  assert.deepEqual(s.plans, { D5: 'warehouse', B3: 'brick' })
  step(s, 'build:timber')
  s = reload(s)
  const preview = winterPreview(s)
  assert.equal(preview.cash, 2)
  assert.deepEqual(preview.built, ['B1', 'B3', 'D5'])
  step(s, 'begin')
  assert.equal(s.cash, 2)
  assert.deepEqual(s.plans, {})
  assert.deepEqual(s.works, preview.works)
  assert.deepEqual(s.discard, ['A2', 'B1', 'B3', 'D5'])
  for (const p of preview.built) {
    assert.ok(s.insured.includes(p))
    assert.ok(!s.dead.includes(p))
    assert.equal(s.discard.filter((c) => c === p).length, 1)
  }
  assert.equal(resistance('B1', s.works), 0)
  assert.equal(resistance('B3', s.works), 1)
  assert.deepEqual(needs({ B1: 2, B3: 2, D5: 2 }, s.works), { B1: 2, B3: 1, D5: 2 })
  assert.equal(rate[kindAt('D5', s.works)], 4)
  assert.equal(claim[kindAt('D5', s.works)], 12)
})

test('D5 is an actual corridor. Restoring it transmits fire, while a cistern protects the eastern row', () => {
  const s = firstWinter()
  run(s, 'plot:D5', 'build:warehouse')
  const before = structuredClone(s)
  const { sparks, example } = exposure(s, 'D5')
  assert.deepEqual(sparks, [10, 15])
  assert.equal(example!.round, 10)
  assert.deepEqual(example!.added, ['D4', 'D3'])
  assert.deepEqual(s, before)
  const city = structuredClone(s)
  step(city, 'build:cistern')
  const shield = exposure(city, 'D5').example!
  assert.equal(shield.round, 16)
  assert.deepEqual(shield.spared, ['E5', 'E4', 'E3', 'E2'])
  step(city, 'begin')
  assert.ok(city.dead.includes('D5') && !lots(city).includes('D5'))
  assert.equal(occupied(city), 14)
  assert.equal(supply('D4', city.works), 1)
  assert.equal(supply('E5', city.works), 1)
  assert.equal(supply('E4', city.works), 0)
  assert.deepEqual(needs({ E5: 2, D4: 2 }, city.works), {})
  assert.ok(!saleable(city, 'D5') && !city.insured.includes('D5'))
  run(s, 'begin', 'reveal')
  // R1 E1 can be saved by the inherited engine. B3 is still a firebreak.
  run(s, 'tool:R', 'plot:E1', 'commit', 'next', 'reveal')
  assert.equal(s.round, 10)
  assert.equal(outlook(s).payouts.D5, 12)
  assert.equal(outlook(s).nextNeed.D4, 1)
  step(s, 'commit')
  assert.ok(s.dead.includes('D5'))
  assert.equal(lossAt(s, 'D5')!.round, 10)
  assert.ok(!s.insured.includes('D5') && ![...s.pile, ...s.hand, ...s.discard].includes('D5'))
})

test('Squares create reachable sales without providing premiums or reopening sparks', () => {
  const original = firstWinter(),
    block = structuredClone(original)
  run(original, 'begin')
  run(block, 'plot:C2', 'build:square', 'begin')
  assert.ok(!saleable(original, 'C3') && saleable(block, 'C3'))
  assert.ok(!saleable(block, 'C2'))
  assert.equal(block.cash, original.cash - projects.square.cost)
  assert.deepEqual(block.insured, original.insured)
  assert.deepEqual(block.pile, original.pile)
  assert.deepEqual(block.discard, original.discard)
  assert.ok(block.dead.includes('C2') && !lots(block).includes('C2'))
})

test('A finished campaign can branch before an earlier winter without changing history', () => {
  const s = firstWinter()
  run(s, 'plot:B3', 'build:warehouse', 'begin', 'reveal')
  while (!s.result) {
    if (s.phase === 'wave') step(s, 'commit')
    else if (s.phase === 'winter') step(s, 'begin')
    else step(s, s.phase === 'sales' ? 'reveal' : 'next')
  }
  assert.equal(s.won, false)
  assert.equal(annualAccounts(s, 2).closing, s.cash)
  const original = structuredClone(s)
  assert.equal(review(s, 8).works.B3, undefined)
  assert.equal(review(s, 9).works.B3, 'warehouse')
  assert.ok(aftermath(s, s.history[8]!).fallen.includes('B3'))
  const w = replayFrom(s, 8, true)
  assert.equal(w.phase, 'winter')
  assert.equal(w.cash, 10)
  assert.deepEqual(w.plans, { B3: 'warehouse' })
  run(w, 'plot:B3', 'build:cistern', 'begin', 'reveal')
  assert.equal(outlook(w).need.B3, undefined)
  assert.deepEqual(s, original)
})

test('An empty lot previews the timber alternative and a signed public work cannot be redeveloped', () => {
  const s = firstWinter()
  step(s, 'plot:D5')
  const before = structuredClone(s)
  const gap = lotOutlook(s, 'D5')
  assert.deepEqual(gap.example!.spared, ['D4', 'D3'])
  assert.equal(gap.examples.length, 8)
  assert.deepEqual(s, before)
  step(s, 'build:cistern')
  const built = lotOutlook(s, 'D5')
  assert.deepEqual(built.example!.spared, ['E5', 'E4', 'E3', 'E2'])
  assert.equal(built.examples.filter((r) => r.spared.length > 0).length, 2)
  step(s, 'begin')
  assert.throws(() => beginYear(s), /between years/)
  assert.throws(() => planProject(s, 'brick'), /between years/)
  const winter = replayFrom(exampleCity('public'), 16, true)
  step(winter, 'plot:C2')
  assert.throws(() => step(winter, 'build:timber'), /vacant/)
  const invalid = { ...winter, plans: { ...winter.plans, C2: 'timber' as const } }
  const snapshot = structuredClone(invalid)
  assert.throws(() => step(invalid, 'begin'), /Invalid winter/)
  assert.deepEqual(invalid, snapshot)
})

test('The same first year leads to two playable histories, with real effects elsewhere', () => {
  const civic = exampleCity('public'),
    privateCity = exampleCity('warehouse')
  assert.deepEqual(civic.history.slice(0, 8), privateCity.history.slice(0, 8))
  for (const s of [civic, privateCity]) {
    assert.ok(s.won)
    assert.equal(s.round, 24)
    assert.equal(s.history.length, 24)
    assert.equal(s.winters.length, 2)
    assert.equal(s.insured.length, 13)
    for (const n of [1, 2, 3]) {
      const a = annualAccounts(s, n)
      assert.equal(a.closing, s.history[8 * n - 1]!.cash)
      const records = s.history
        .slice((n - 1) * 8, n * 8)
        .flatMap((r) => plots.map((p) => propertyAccount(s, r, p)))
      assert.equal(
        records.reduce((v, r) => v + r.premium, 0),
        a.premiums,
      )
      assert.equal(
        records.reduce((v, r) => v + r.claim, 0),
        a.claims,
      )
    }
    assert.deepEqual(changes(review(s, 8))!.replanned, [])
    const early = replayFrom(s, 8, true)
    assert.equal(early.cash, 11)
    assert.deepEqual(early.plans, s.winters[0]!.projects)
    assert.ok(!early.previous?.example)
    const redo = replayFrom(s, 16, true)
    assert.deepEqual(redo.works, s.winters[0]!.projects)
    assert.deepEqual(redo.plans, s.winters[1]!.projects)
  }
  assert.deepEqual([civic.cash, 25 - civic.dead.length, occupied(civic)], [48, 14, 18])
  assert.deepEqual(
    [privateCity.cash, 25 - privateCity.dead.length, occupied(privateCity)],
    [71, 15, 15],
  )
  assert.deepEqual(
    [1, 2, 3].map((n) => annualAccounts(privateCity, n).rebuilt),
    [0, 12, 24],
  )
  assert.deepEqual(
    [1, 2, 3].map((n) => annualAccounts(civic, n).rebuilt),
    [0, 0, 4],
  )
  const difference = changes(civic)!
  assert.deepEqual(difference.replaced, ['A1'])
  assert.deepEqual(difference.lost, ['A3', 'A5', 'B5'])
  assert.deepEqual(difference.gained, ['A4', 'B2', 'E2'])
  assert.deepEqual(aftermath(civic, civic.history[13]!).supplied, [
    { to: 'D2', sources: ['C2'], water: 1, wave: 1 },
  ])
  assert.deepEqual(aftermath(privateCity, privateCity.history[13]!).supplied, [])
  assert.equal(review(civic, 8).works.C2, undefined)
  assert.equal(review(civic, 9).works.C2, 'cistern')
  assert.equal(review(civic, 16).works.D5, undefined)
  assert.equal(review(civic, 17).works.D5, 'cistern')
  assert.deepEqual(aftermath(civic, civic.history[23]!).blocked.sort(), ['A5', 'C5'])
})

test('Winter forecasts match incidents played without crews on the proposed map', () => {
  // Provide ample cash so immediate insolvency cannot hide a later wave.
  // Start each incident on a clean copy of the signed plan, as the UI promises.
  function unattended(winter: State) {
    const opening = structuredClone(winter)
    step(opening, 'begin')
    const reach = policyReach(opening)
    assert.deepEqual(
      plots.filter((p) => reach.distance.get(p) === 1),
      plots.filter((p) => saleable(opening, p)),
    )
    return yearSchedule(opening).map((_, i) => {
      const fire = structuredClone(opening)
      fire.round += i
      step(fire, 'reveal')
      while (fire.phase === 'wave' && !fire.result) step(fire, 'commit')
      const record = fire.history.at(-1)!
      assert.ok(!record.unpaid)
      return { lost: record.waves.flatMap((w) => w.burned), paths: aftermath(fire, record).paths }
    })
  }
  const archived = exampleCity('public')
  for (const city of [
    firstWinter(),
    replayFrom(archived, 8, true),
    replayFrom(archived, 16, true),
  ]) {
    city.cash = 1000
    for (const p of lots(city)) {
      const alternate = structuredClone(city)
      run(alternate, 'plot:' + p, 'build:vacant')
      const gap = unattended(alternate)
      for (const project of Object.keys(projects)) {
        step(alternate, 'build:' + project)
        const actual = unattended(alternate)
        const { examples } = exposure(alternate, p)
        for (const [i, expected] of examples.entries()) {
          const after = actual[i]!,
            before = gap[i]!
          const label = [city.round, p, project, expected.round].join(' ')
          assert.equal(expected.falls, after.lost.includes(p), label)
          assert.deepEqual(
            expected.added,
            after.lost.filter((q) => q !== p && !before.lost.includes(q)),
            label,
          )
          assert.deepEqual(
            expected.spared,
            before.lost.filter((q) => !after.lost.includes(q)),
            label,
          )
          for (const path of expected.paths)
            assert.ok(
              after.paths.some(
                (r) => r.from === path.from && r.to === path.to && r.heat === path.heat,
              ),
              label,
            )
        }
      }
    }
  }
})
