import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, step, outlook, type State } from '../src/engine/index.ts'
import { firstWinter, exampleCity } from '../src/engine/decisions.ts'
import { continuation, opening } from '../src/engine/opening.ts'
import { review } from '../src/engine/history.ts'
import { board } from '../src/ui/art.ts'
import { annual, impactReport, plans, winterPanel } from '../src/ui/campaign.ts'
import { experimentLedger } from '../src/ui/experiments.ts'
import { forecastPanel } from '../src/ui/forecast.ts'
import { reachPanel, reachWarning } from '../src/ui/reach.ts'
import { ending, plotHistory } from '../src/ui/record.ts'
import { compareMaps, studyPanel } from '../src/ui/study.ts'

const run = (s: State, ...orders: string[]) => {
  for (const order of orders) step(s, order)
}
const count = (html: string, regex: RegExp) => (html.match(regex) || []).length

test('Winter map, fire examples and book change together before signing', () => {
  const s = firstWinter()
  step(s, 'plot:D5')
  const before = structuredClone(s)
  assert.match(winterPanel(s), /gap protects D4, D3/)
  assert.match(board(s), /D4, Brick, protected by this plan, insured/)
  assert.equal(count(board(s), /class="lot-mark"/g), 12)
  assert.equal(count(impactReport(s), /class="row"/g), 8)
  assert.deepEqual(s, before)

  step(s, 'build:warehouse')
  assert.match(board(s), /D4, Brick, exposed by this plan, insured, 2 heat from D5/)
  assert.match(board(s), /D5, Warehouse, choose construction, insured/)
  assert.equal(count(board(s), /class="effect-label"/g), 2)
  assert.match(winterPanel(s), /£4 premium · £12 claim/)
  assert.match(plans(s, true), /Opening cash<\/span><b>£7/)
  assert.doesNotMatch(forecastPanel(s, 2)[1], /<s>D5<\/s>/)

  step(s, 'build:cistern')
  assert.match(impactReport(s), /Protected · E5, E4, E3, E2/)
  assert.equal(count(board(s), /class="effect-label"/g), 4)
  assert.equal(count(forecastPanel(s, 2)[1], /<s>D5<\/s>/g), 2)
  assert.match(forecastPanel(s, 2)[1], /E5\*/)
  assert.equal(forecastPanel(s, 3)[0], 'High Summer forecast')
  assert.equal(s.cash, before.cash)
})

test('City history shows plot changes and cistern service in the appropriate years', () => {
  const civic = exampleCity('public')
  const earlier = review(civic, 8)
  const later = review(civic, 14)
  const final = review(civic, 24)
  assert.doesNotMatch(board(earlier), /permanent firebreak/)
  assert.match(board(later), /C2, Cistern, permanent firebreak/)
  assert.match(ending(civic, later), /Cistern supply from <b>C2<\/b>.+<b>D2<\/b>/)
  assert.match(ending(civic, final), /Civic distinction · 18 occupied plots/)
  assert.match(ending(civic, final), /Now public sites · A1/)
  assert.match(plotHistory(civic, 'C2')[1], /Supplied D2/)
  assert.match(annual(civic, 3), /Includes £4 from rebuilt properties/)
  const warehouses = exampleCity('warehouse')
  assert.match(annual(warehouses, 3), /Includes £24 from rebuilt properties/)
  assert.match(plotHistory(warehouses, 'C3')[1], /Premium · £4/)
})

test('Policy reach follows pending losses, including the three isolated addresses on deal 2', () => {
  const s = continuation('C2')
  run(
    s,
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
  const [title, html] = reachPanel(s)
  assert.equal(title, 'Policy reach')
  assert.match(
    reachWarning(s, outlook(s).lost),
    /Only 11 buildings remain connected. You need 12 policies/,
  )
  assert.match(html, /After this wave · 11 of 14 buildings/)
  assert.match(html, /Cut off · A2, A5, C5/)
  assert.equal(count(html, /aria-label="[A-E][1-5] isolated"/g), 3)
  step(s, 'commit')
  assert.match(reachPanel(s)[1], /On this map · 11 of 14 buildings/)
})

test('The two experiment ledgers report settled and pending amounts accurately', () => {
  const g = initial(0, 'confidence', 'crosswinds')
  run(g, 'reveal', 'tool:E', 'plot:C2', 'commit', 'tool:B', 'plot:B2')
  assert.match(experimentLedger(g)[1], /Review at the office/)
  step(g, 'commit')
  const score = experimentLedger(g)[1]
  assert.match(score, /70 → 62/)
  assert.match(score, /Rescued · C2/)
  assert.match(score, /Lost · B1, A1/)
  const r = initial(0, 'reserve', 'crosswinds')
  run(r, 'reveal', 'tool:$', 'plot:C2', 'tool:$', 'plot:C2')
  assert.match(experimentLedger(r)[1], /Pending this wave<\/span><b>2 · £4/)
  step(r, 'commit')
  assert.match(experimentLedger(r)[1], /2 used · 6 left/)
})

test('The exercise withholds planner feedback until the predictions are locked', () => {
  const one = opening(),
    two = opening(true)
  step(one, 'reveal')
  for (const s of [one, two]) run(s, 'commit', 'commit')
  const trial = { first: one.history[0]! }
  assert.doesNotMatch(studyPanel(one, {}), /planner|Compare the openings|!practice/)
  const pending = studyPanel(two, trial)
  assert.doesNotMatch(
    pending,
    /planner|Correct predictions|!practice|!maps|draw-order|draw-card cart/,
  )
  assert.equal(count(pending, /class="draw-card /g), 6)
  const results = studyPanel(two, { ...trial, prediction: { spark: 'blocked', cart: '3' } })
  assert.match(results, /Correct predictions<\/span><b>2 \/ 2/)
  assert.equal(count(results, /class="draw-card cart"/g), 2)
  assert.equal(count(results, /class="draw-order"/g), 4)
  assert.match(results, /!maps:save_both:1/)
  assert.match(results, /!study-download/)
  assert.match(results, /!practice:B1/)
  assert.match(results, /!practice:C2/)
})

test('The no-sale debrief changes the map while the portfolio stays fixed', () => {
  for (const [route, initial, final] of [
    ['save_both', 25, 16],
    ['leave_C2', 24, 21],
    ['leave_B1', 24, 15],
  ] as const) {
    const before = compareMaps(route, 1)
    assert.match(before, new RegExp(initial + ' standing'))
    assert.match(before, /5 policies · £8/)
    const after = compareMaps(route, 3)
    assert.match(after, new RegExp(final + ' standing'))
    assert.match(after, /9 policies · £7/)
    assert.match(after, /inert aria-hidden="true"/)
    assert.equal(count(after, /fresh-loss/g), route === 'leave_C2' ? 3 : 9)
  }
})
