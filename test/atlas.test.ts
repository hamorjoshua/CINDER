import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import {
  companies,
  flags,
  last,
  replay,
  snapshot,
  tick,
  totals,
  type Deal,
} from '../scripts/atlas/model.ts'
import { report } from '../scripts/atlas/report.ts'
import {
  exampleCity,
  firstWaveResponses,
  replayFrom,
  twoWaterOrders,
} from '../src/engine/decisions.ts'
import { aftermath } from '../src/engine/history.ts'
import { initial, plots, step, winterPreview } from '../src/engine/index.ts'
import { printMap } from '../src/ui/folio.ts'

const exported = execFileSync(
  'python3',
  [
    '-c',
    [
      'import sys',
      'from commission_trials import study',
      'for seed in (0, 1, 5, 8, 1078):',
      '    study(1, seed, replays=sys.stdout)',
    ].join('\n'),
  ],
  { encoding: 'utf8' },
)
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line) as Deal)

test('the study export reproduces the two playable contract records from orders alone', () => {
  const source = exported[0]!
  const original = structuredClone(source)
  const pair = replay(source)
  for (const company of companies) {
    assert.deepEqual(pair[company], { ...exampleCity(company), previous: null })
  }
  assert.deepEqual(source, original)
  assert.deepEqual(
    exported.map((d) => flags(replay(d))),
    [197, 10, 16, 32, 4],
  )
  const short = structuredClone(source)
  short.plans.commission.rounds.pop()
  assert.throws(() => replay(short), /Unfinished commission record/)
})

test('both histories show the signed plans, expire the right policies and stop on failure', () => {
  assert.equal(tick(0), 0)
  assert.equal(last, 26)
  for (const deal of exported) {
    const pair = replay(deal)
    assert.deepEqual(pair.dividend.history.slice(0, 8), pair.commission.history.slice(0, 8))
    for (const city of Object.values(pair)) {
      const original = structuredClone(city)
      assert.deepEqual(snapshot(city, 0), initial(deal.seed, 'campaign'))
      for (const r of city.history) {
        const view = snapshot(city, tick(r.round))
        const after = aftermath(city, r)
        assert.equal(view.cash, r.cash)
        assert.deepEqual(view.insured, after.insured)
        assert.deepEqual([...view.dead].sort(), after.dead.sort())
        assert.equal(view.round, r.round)
        const [title, body] = report(view)
        assert.match(title, /Fire report/)
        assert.equal(body.match(/data-plot=/g)?.length, 25)
        assert.doesNotMatch(body, /undefined|NaN/)
      }
      for (const w of city.winters) {
        const signing = snapshot(city, tick(w.after) + 1)
        assert.equal(signing.phase, 'winter')
        assert.deepEqual(signing.plans, w.projects)
        const before = city.history[w.after - 1]!,
          next = city.history[w.after]!
        assert.deepEqual(winterPreview(signing).expired, w.expired)
        const start = totals(signing)
        assert.equal(start.cash, before.cash - w.cost)
        assert.deepEqual([...start.insured, ...next.sales], next.insured)
        assert.deepEqual([...start.dead].sort(), [...next.dead].sort())
        const paper = printMap(signing, 'D5', 'end', 'Signed work')
        assert.equal(
          paper.match(/class="paper-plan"/g)?.length ?? 0,
          Object.keys(w.projects).length,
        )
        assert.equal(paper.match(/class="insured"/g)?.length ?? 0, start.insured.length)
        assert.equal(paper.match(/aria-pressed=/g)?.length, plots.length)
        assert.match(report(signing)[1], /After signing/)
      }
      for (let t = tick(city.round); t <= last; t++) assert.equal(snapshot(city, t), city)
      assert.deepEqual(city, original)
    }
  }
})

test('deal 1078 gives the player the Dividend hand before the uninsured C5 decision', () => {
  const { dividend, commission } = replay(exported.find((d) => d.seed === 1078)!)
  const fire = replayFrom(dividend, 20)
  step(fire, 'reveal')
  const opening = twoWaterOrders()
  assert.deepEqual(opening, { ...fire, previous: null })
  assert.deepEqual(opening.hand, ['C4', 'A1', 'D3'])
  assert.ok(!opening.insured.includes('C5'))
  assert.deepEqual(opening.moves, [])
  assert.equal(opening.cash, 45)
  const replies = firstWaveResponses()
  assert.deepEqual(replies, [
    { sites: ['C5', 'D3'], burned: [['B4'], ['C4'], ['C3']], claims: 25, cash: 13 },
    { sites: ['B4', 'C5'], burned: [['D3'], ['D2'], ['D1']], claims: 26, cash: 12 },
    { sites: ['B4', 'D3'], burned: [['C5'], ['C4', 'B5'], ['C3', 'B4']], claims: 37, cash: 0 },
  ])
  assert.deepEqual(
    dividend.history[19]!.waves.map((w) => w.burned),
    replies[0]!.burned,
  )
  assert.deepEqual(
    commission.history[19]!.waves.map((w) => w.burned),
    [[]],
  )
  assert.deepEqual([dividend.cash, commission.cash], [27, 35])
})
