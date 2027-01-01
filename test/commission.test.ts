import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  adjacent,
  initial,
  step,
  resume,
  forecast,
  outlook,
  plots,
  projects,
  lots,
  winterPreview,
  compareProjects,
  standing,
  occupied,
  publicCount,
  campaignPassed,
  distinction,
  constructionCost,
  shortfalls,
  type Contract,
  type State,
  type Use,
} from '../src/engine/index.ts'
import {
  exampleCity,
  firstWinter,
  replayFrom,
  tryLot,
  warehouseCall,
  winterCity,
} from '../src/engine/decisions.ts'
import {
  aftermath,
  campaignAccounts,
  propertyStages,
  propertyTotals,
  review,
  annualAccounts,
} from '../src/engine/history.ts'
import { building, finished, proposal, vacancy } from '../src/ui/illustrations.ts'
import { board } from '../src/ui/art.ts'
import { continuations, plans, projectComparison, winterRules } from '../src/ui/campaign.ts'
import {
  cityStats,
  closingReport,
  contractReport,
  contractStrip,
  position,
} from '../src/ui/contracts.ts'
import { district, folio } from '../src/ui/folio.ts'
import { ending, plotHistory } from '../src/ui/record.ts'

const run = (s: State, ...orders: string[]) => orders.forEach((a) => step(s, a))
const reload = (s: State): State => resume(JSON.parse(JSON.stringify(s)))
const choices: Use[] = ['vacant', 'warehouse', 'cistern', 'square', 'timber', 'brick']

// No draws or dispatch. All four sparks fall on gaps. Set cash immediately
// before the last renewals and office bill so exact boundaries are testable.
function close(contract: Contract, cash: number, buildings: number, policies = 12) {
  const s = initial(9, 'campaign')
  s.round = 24
  s.contract = contract
  s.dead = [...new Set([...forecast(s)[2].split(' '), ...plots])].slice(0, 25 - buildings)
  s.works = { A5: 'square', C5: 'cistern' }
  s.insured = plots.filter((p) => !s.dead.includes(p)).slice(0, policies)
  s.pile = []
  s.cash = cash + 6 - Math.floor(policies / 3)
  step(s, 'reveal')
  assert.equal(s.cash, cash)
  return s
}

test('Only the closing balance and private buildings settle a signed target', () => {
  for (const [contract, cash, n, won] of [
    ['unrestricted', 0, 12, true],
    ['dividend', 50, 13, true],
    ['dividend', 49, 18, false],
    ['commission', 0, 16, true],
    ['commission', 72, 15, false],
    ['commission', 72, 14, false],
  ] as const) {
    const s = close(contract, cash, n)
    assert.equal(s.won, won)
    assert.equal(campaignPassed(s), true)
    assert.equal(standing(s), n)
    assert.equal(publicCount(s), 2)
    assert.equal(occupied(s), n + 2)
    assert.equal(distinction(s), n + 2 >= 16)
    assert.equal(shortfalls(s)[contract] === 0, won)
    if (!won) assert.match(s.result, /All inspections passed/)
  }
  assert.match(close('dividend', 49, 18).result, /£1 short/)
  assert.match(position(close('dividend', 49, 18)), /£1 short/)
  assert.match(position(close('commission', 50, 15)), /1 short/)
  assert.equal(position(close('commission', 50, 16)).match(/>Met</g)?.length, 2)
  assert.match(close('commission', 51, 15).result, /15 stood/)
  const mixed = close('commission', 51, 15)
  assert.match(cityStats(mixed, 'commission'), /Buildings.*15 \/ 16.*Plots in use.*>17</)
  assert.match(cityStats(mixed, 'unrestricted'), /Buildings.*>15<.*Plots in use.*17 \/ 16/)

  for (const contract of ['commission', 'dividend', 'unrestricted'] as const) {
    const under = close(contract, 70, 18, 11)
    assert.match(under.result, /Inspection failed/)
    assert.equal(campaignPassed(under), false)
    assert.equal(distinction(under), false)
    assert.equal(position(under).match(/Ineligible/g)?.length, 2)
    assert.doesNotMatch(position(under), /Target reached|>Met</)
    const bankrupt = close(contract, -1, 18)
    assert.match(bankrupt.result, /office/)
    assert.equal(campaignPassed(bankrupt), false)
    assert.equal(distinction(bankrupt), false)
    assert.equal(position(bankrupt).match(/Ineligible/g)?.length, 2)
  }
})

test('Only the first winter offers a contract. It changes no deck, equipment or RNG', () => {
  for (const mode of ['standard', 'campaign', 'drought', 'confidence', 'reserve', 'charter']) {
    const s = initial(16, mode)
    assert.throws(() => step(s, 'contract:commission'))
    assert.equal(contractStrip(s), '')
  }
  const baseline = firstWinter()
  assert.equal(baseline.contract, 'unrestricted')
  assert.match(plans(baseline, true), /Choose your contract/)
  assert.match(contractReport(baseline), /16 occupied plots/)
  run(baseline, 'plot:D5', 'build:warehouse', 'begin')
  for (const id of ['unrestricted', 'dividend', 'commission']) {
    const s = firstWinter()
    run(
      s,
      'plot:D5',
      'build:warehouse',
      'contract:dividend',
      'contract:commission',
      'contract:' + id,
    )
    assert.equal(s.contract, id)
    const snapshot = structuredClone(s)
    for (const bad of ['', 'none', 'toString', '__proto__'])
      assert.throws(() => step(s, 'contract:' + bad))
    assert.deepEqual(s, snapshot)
    assert.equal(s.cash, 10)
    if (id === 'dividend') {
      assert.match(contractStrip(s), /£7 of £50 · £3 reconstruction/)
      assert.match(plans(s, true), /£43 to go/)
    }
    if (id === 'commission') assert.match(plans(s, true), /2 buildings to go/)
    const next = reload(s)
    step(next, 'begin')
    assert.equal(constructionCost(next), 3)
    assert.equal(next.contract, id)
    assert.throws(() => step(next, 'contract:unrestricted'))
    assert.deepEqual({ ...next, contract: baseline.contract, log: baseline.log }, baseline)
  }
})

test('Existing winters, old undo frames and complete saves resume unrestricted', () => {
  const s = firstWinter()
  const pending = structuredClone(s)
  run(pending, 'plot:D5', 'build:warehouse')
  for (const frame of [s, pending, exampleCity('public'), initial(9)]) {
    const old = JSON.parse(JSON.stringify(frame))
    delete old.contract
    delete old.alternatives
    const restored = resume(old)
    assert.equal(restored.contract, 'unrestricted')
    assert.deepEqual(restored.alternatives, {})
    assert.deepEqual(restored, { ...frame, alternatives: {} })
    if (restored.plans.D5) {
      assert.equal(compareProjects(restored, 'D5').prior, 'vacant')
      run(restored, 'contract:dividend', 'begin')
      assert.equal(restored.works.D5, 'warehouse')
    }
  }
})

test('A winter revision remembers its terms only while they still apply', () => {
  for (const contract of ['commission', 'dividend'] as const) {
    const city = exampleCity(contract)
    const first = replayFrom(city, 8, true)
    assert.equal(first.contract, contract)
    const second = replayFrom(city, 16, true)
    assert.equal(second.contract, contract)
    assert.throws(() => step(second, 'contract:unrestricted'), /first winter/)
    assert.doesNotMatch(plans(second, true), /data-a="contract:/)
    assert.equal(replayFrom(city, 8).contract, 'unrestricted')
    assert.equal(replayFrom(city, 9).contract, contract)
    assert.equal(replayFrom(city, 21).contract, contract)
    const old = structuredClone(first)
    run(first, 'contract:unrestricted', 'begin')
    step(old, 'begin')
    assert.deepEqual({ ...first, contract: old.contract, log: old.log }, old)
  }
})

test('The previous proposal is per address, survives saving, and shares every other order', () => {
  const s = firstWinter()
  run(
    s,
    'plot:D5',
    'build:cistern',
    'build:warehouse',
    'build:warehouse',
    'plot:A1',
    'build:timber',
    'build:brick',
    'plot:B1',
    'build:warehouse',
    'plot:D5',
  )
  const check = reload(s)
  assert.deepEqual(check.alternatives, { D5: 'cistern', A1: 'timber', B1: 'vacant' })
  assert.throws(() => step(check, 'build:cistern'), /exceeds your cash/)
  const { prior, current, left, right } = compareProjects(check, 'D5')
  assert.equal(prior, 'cistern')
  assert.equal(current, 'warehouse')
  assert.deepEqual(left.works, { A1: 'brick', B1: 'warehouse', D5: 'cistern' })
  assert.equal(left.cash, -2)
  assert.deepEqual(right, winterPreview(check))
  assert.equal(right.cash, 0)
  assert.match(projectComparison(check), /£2 over budget/)
  assert.deepEqual(s, check)
  run(check, 'build:vacant')
  assert.equal(compareProjects(check, 'D5').prior, 'warehouse')
  assert.equal(compareProjects(check, 'D5').current, 'vacant')
  step(check, 'begin')
  assert.deepEqual(check.alternatives, {})
  assert.equal(check.works.D5, undefined)
})

test('Every pair of projects predicts actual unopposed losses and claims, both winters', () => {
  function unattended(plan: State) {
    const signed = structuredClone(plan)
    step(signed, 'begin')
    return Array.from({ length: 8 }, (_, i) => {
      const fire = structuredClone(signed)
      fire.round += i
      step(fire, 'reveal')
      while (fire.phase === 'wave' && !fire.result) step(fire, 'commit')
      const r = fire.history.at(-1)!
      const { fallen, paths } = aftermath(fire, r)
      assert.ok(!r.unpaid)
      return { fallen, paths, claims: r.waves.reduce((n, w) => n + w.claims, 0) }
    })
  }
  const saved = exampleCity('public')
  for (const city of [firstWinter(), replayFrom(saved, 8, true), replayFrom(saved, 16, true)]) {
    city.cash = 1000
    for (const p of lots(city)) {
      const real = new Map(
        choices.map((id) => {
          const s = structuredClone(city)
          run(s, 'plot:' + p, 'build:' + id)
          return [id, unattended(s)]
        }),
      )
      for (const a of choices)
        for (const b of choices) {
          if (a === b) continue
          const s = structuredClone(city)
          run(s, 'plot:' + p, 'build:' + a, 'build:' + b)
          const view = compareProjects(s, p)
          assert.equal(view.prior, a)
          assert.equal(view.current, b)
          assert.deepEqual(
            view.examples.map((r) => r.before),
            real.get(a),
            p + ' previous ' + a,
          )
          assert.deepEqual(
            view.examples.map((r) => r.after),
            real.get(b),
            p + ' proposed ' + b,
          )
        }
    }
  }
})

test('Deal 16 compares a stress test with actual crew orders and sequential receipts', () => {
  const s = firstWinter()
  run(s, 'plot:D5', 'build:warehouse')
  const forecast = compareProjects(s, 'D5')
  assert.deepEqual(forecast.example?.added, ['D4', 'D3'])
  assert.deepEqual(
    forecast.example?.paths.map(({ from, to }) => [from, to]),
    [
      ['D5', 'D4'],
      ['D4', 'D3'],
    ],
  )
  assert.match(projectComparison(s), /Without crews · Year 2/)
  assert.match(continuations(s), /With crews|with crews/)
  step(s, 'build:cistern')
  const pair = compareProjects(s, 'D5')
  assert.deepEqual(
    [pair.prior, pair.current, pair.left.cash, pair.right.cash],
    ['warehouse', 'cistern', 7, 5],
  )
  assert.deepEqual(pair.examples[7]!.spared, ['E5', 'E4', 'E3', 'D4', 'E2', 'D3'])
  assert.deepEqual(compareProjects(s, 'D5', 'vacant').examples[7]!.spared, ['E5', 'E4', 'E3', 'E2'])
  const receipts = { vacant: 52, timber: 41, brick: 45, warehouse: 48, square: 51, cistern: 53 }
  for (const use of choices) {
    const record = winterCity(use)
    assert.deepEqual(record.history.slice(0, 8), s.history)
    assert.equal(record.won, true)
    assert.equal(record.contract, 'unrestricted')
    assert.equal(record.round, 24)
    assert.equal(record.cash, receipts[use])
    assert.equal(record.insured.length, 13)
    assert.equal(occupied(record), use === 'vacant' ? 16 : 17)
    assert.deepEqual(record.winters[0]!.projects, use === 'vacant' ? {} : { D5: use })
    assert.equal(aftermath(record, record.history[9]!).fallen.includes('D4'), false)
  }
  const record = winterCity('warehouse')
  assert.deepEqual(
    record.history[9]!.waves[0]!.moves.filter((move) => move.includes('D5')),
    [
      ['H', 'D5'],
      ['$', 'D5'],
    ],
  )
  assert.deepEqual(propertyTotals(record, 'D5'), {
    premiums: 12,
    claims: 0,
    construction: 3,
    water: 6,
  })
  assert.deepEqual(
    propertyStages(winterCity('vacant'), 'D5').map((v) => v.moment),
    ['opening', 'burned', 'vacant', 'plan', 'built', 'closing'],
  )
})

test('The last £2 can stop the warehouse fire or fight its spread after a £12 claim', () => {
  const record = winterCity('warehouse')
  const fire = record.history[9]!
  const s = reload(warehouseCall())
  assert.deepEqual(s.hand, fire.draw)
  assert.deepEqual(s.moves, fire.waves[0]!.moves.slice(0, -1))
  assert.equal(s.cash, 16)
  assert.equal(s.water - outlook(s).paid, 1)
  assert.equal(outlook(s).claims, 12)
  assert.deepEqual(outlook(s).nextNeed, { D4: 1 })
  assert.match(continuations(s), /data-a="!water-call"/)
  const wait = structuredClone(s)
  run(s, 'tool:$', 'plot:D5')
  assert.equal(outlook(s).cost, 4)
  assert.deepEqual(outlook(s).nextNeed, {})
  step(s, 'commit')
  assert.equal(s.cash, 10)
  assert.equal(s.phase, 'office')
  run(s, 'buy:' + fire.equipment, 'next')
  assert.deepEqual(s.history[9], fire)
  step(wait, 'commit')
  assert.equal(wait.cash, 2)
  assert.equal(wait.wave, 2)
  run(wait, 'tool:$', 'plot:D4', 'commit')
  assert.equal(wait.cash, -3)
  assert.match(wait.result, /office/)
  assert.ok(wait.dead.includes('D5'))
  assert.ok(!wait.dead.includes('D4'))
  assert.deepEqual(propertyTotals(wait, 'D5'), {
    construction: 3,
    water: 0,
    claims: 12,
    premiums: 0,
  })
  assert.equal(campaignAccounts(wait).years[1]!.closing, wait.cash)
  assert.match(district(wait, 'D5'), /£12 claim/)
})

test('Both deal 0 contract runs and the two controls reconcile to their recorded properties', () => {
  for (const [id, cash, policies, buildings, used, spent, premiums, bills, water] of [
    ['warehouse', 71, 13, 15, 15, 12, 188, 1, 30],
    ['public', 48, 13, 14, 18, 14, 164, 0, 26],
    ['dividend', 63, 12, 15, 17, 22, 180, 1, 28],
    ['commission', 25, 13, 20, 22, 28, 157, 0, 36],
  ] as const) {
    const s = exampleCity(id)
    const before = structuredClone(s)
    assert.equal(s.won, true)
    assert.deepEqual(
      [s.cash, s.insured.length, standing(s), occupied(s), constructionCost(s)],
      [cash, policies, buildings, used, spent],
    )
    const accounts = plots.map((p) => propertyTotals(s, p))
    const annual = [1, 2, 3].map((n) => annualAccounts(s, n))
    for (const [key, amount] of [
      ['premiums', premiums],
      ['construction', spent],
      ['claims', bills],
      ['water', water],
    ] as const) {
      assert.equal(
        accounts.reduce((n, total) => n + total[key], 0),
        amount,
      )
      assert.equal(
        annual.reduce((n, total) => n + total[key], 0),
        amount,
      )
    }
    assert.equal(review(s, 8).cash, 11)
    assert.equal(constructionCost(review(s, 8)), 0)
    assert.equal(constructionCost(review(s, 16)), s.winters[0]!.cost)
    assert.equal(distinction(s), used >= 16)
    assert.equal(shortfalls(s).commission === 0, id === 'commission')
    assert.match(ending(s, review(s, 10)), /data-a="\?folio"/)
    assert.match(closingReport(s), new RegExp('£' + cash))
    assert.equal((folio(s).match(/class="print-site /g) || []).length, 50)
    if (id === 'warehouse') {
      assert.match(closingReport(s), /prosperous/)
      assert.match(closingReport(s), /neglected/)
    } else if (id === 'commission') {
      assert.match(closingReport(s), /scene-print rebuilt/)
    } else {
      assert.doesNotMatch(closingReport(s), /scene-print rebuilt/)
    }
    for (const p of plots) {
      assert.equal(building(s, p).style, building(review(s, s.round), p).style)
      assert.doesNotMatch(district(s, p) + plotHistory(s, p)[1], /undefined|NaN/)
    }
    assert.deepEqual(s, before)
  }
})

test('The statement attributes sparks to winter choices or same-year losses and balances the books', () => {
  for (const [id, gaps, publicWorks, fresh, water] of [
    ['warehouse', 15, 0, 7, 0],
    ['public', 13, 6, 7, 10],
    ['dividend', 16, 2, 7, 10],
    ['commission', 12, 2, 5, 12],
    ['b3cistern', 17, 0, 7, 3],
  ] as const) {
    const s = exampleCity(id)
    const { receipts, years, total } = campaignAccounts(s)
    assert.deepEqual(
      [receipts.gap_stops, receipts.public_stops, receipts.fresh_stops, receipts.cistern_water],
      [gaps, publicWorks, fresh, water],
    )
    assert.equal(
      years[0]!.opening +
        total('premiums') +
        total('renewals') -
        total('water') -
        total('claims') -
        total('construction') -
        total('overhead') -
        total('fees') -
        total('purchases'),
      s.cash,
    )
    const statement = closingReport(s)
    assert.match(
      statement,
      new RegExp('Sparks stopped by firebreaks</span><b>' + (gaps + publicWorks + fresh) + '</b>'),
    )
    assert.doesNotMatch(statement, /−£0/)
  }
  const cistern = district(exampleCity('b3cistern'), 'B3')
  assert.match(cistern, /Supplied water to [^<]*B4/)
  assert.match(cistern, /data-a="!print"/)
  const store = district(winterCity('warehouse'), 'D5')
  assert.match(store, /Rescued in 3 incidents/)
  assert.match(store, /Premiums £173 · Claims £0 · Emergency water £40 · Works £11/)
})

test('The street plates and folded plan have stable, accessible, distinct identities', () => {
  const s = firstWinter()
  const initial = reload(s)
  assert.equal(new Set(lots(s).map((p) => vacancy(s, p).index)).size, 6)
  for (const p of lots(s)) assert.deepEqual(building(s, p), building(initial, p))
  assert.equal(
    new Set(Object.keys(projects).map((id) => proposal(id as keyof typeof projects).index)).size,
    5,
  )
  for (const use of choices) {
    if (use === 'vacant') continue
    assert.equal(new Set(plots.map((p) => finished(p, use, 1).index)).size, 3)
    assert.equal(new Set(plots.map((p) => finished(p, use, 2).title)).size, 3)
    const plan = reload(initial)
    run(plan, 'plot:D5', 'build:' + use)
    const markup = board(plan)
    const button = markup.split('<button').find((b) => b.includes('data-plot="D5"'))!
    assert.match(button, /class="plan-mark"/)
    assert.match(button, /proposed (construction|public work)/)
    assert.equal(button.includes('class="insured"'), !!projects[use].kind)
    assert.equal(button.includes('lot-mark'), false)
    assert.equal((markup.match(/class="lot-mark"/g) || []).length, 11)
    assert.deepEqual(building(plan, 'D5'), proposal(use))
    step(plan, 'begin')
    assert.deepEqual(building(plan, 'D5'), finished('D5', use, 1))
    assert.deepEqual(building(reload(plan), 'D5'), building(plan, 'D5'))
    assert.doesNotMatch(board(plan), /class="plan-mark"/)
  }
  assert.deepEqual(s, initial)
})

test('the illustrated guide previews the actual design for each address without placing orders', () => {
  const winter = firstWinter()
  const original = structuredClone(winter)
  const guide = winterRules()
  assert.doesNotMatch(guide, /selected-design/)
  assert.equal(guide.match(/role="img"/g)?.length, 5 * 4 + 9)
  for (const p of lots(winter)) {
    const selected = { ...winter, focus: p }
    const book = winterRules(selected)
    assert.equal(book.match(/class="selected-design"/g)?.length, 5)
    for (const id of Object.keys(projects) as Array<keyof typeof projects>) {
      const draft = structuredClone(selected)
      step(draft, 'build:' + id)
      step(draft, 'begin')
      const pattern = building(draft, p)
      assert.ok(
        book.includes(
          `<span class="selected-design"><span class="tile engraving" role="img" aria-label="${pattern.title}"`,
        ),
        p + ' ' + id,
      )
      assert.ok(book.includes(proposal(id).title))
    }
  }
  assert.deepEqual(winter, original)
})

test('Vacancies age through a second winter without changing the rules or drawing cards', () => {
  const first = firstWinter()
  const waiting = lots(first)
  for (const p of waiting) {
    for (const q of waiting.filter((other) => adjacent(p, other)))
      assert.notEqual(vacancy(first, p).title, vacancy(first, q).title, p + ' and ' + q)
  }
  const record = winterCity('vacant')
  const second = replayFrom(record, 16, true)
  for (const p of Object.keys(second.plans)) run(second, 'plot:' + p, 'build:vacant')
  const before = structuredClone(second)
  const resumed = reload(second)
  const inYearTwo = review(record, 10)
  for (const p of waiting) {
    assert.deepEqual(building(inYearTwo, p), building(first, p))
    assert.notEqual(building(second, p).title, building(first, p).title)
    assert.deepEqual(building(second, p), building(resumed, p))
  }
  assert.equal(board(second), board(resumed))
  assert.deepEqual(second, before)
  step(resumed, 'begin')
  for (const p of waiting) assert.deepEqual(building(second, p), building(resumed, p))
})

test('The same neighborhood passes through fire, plans and completed work before later sales', () => {
  const s = winterCity('warehouse')
  const stages = propertyStages(s, 'D5')
  assert.deepEqual(
    stages.map((stage) => stage.moment),
    ['opening', 'burned', 'plan', 'built', 'closing'],
  )
  assert.deepEqual(
    stages.map((stage) => building(stage.view, 'D5').plate),
    ['city', 'ash', 'proposals', 'commerce', 'commerce'],
  )
  const completed = stages[3]!.view
  const signed = firstWinter()
  run(signed, 'plot:D5', 'build:warehouse', 'begin')
  for (const field of ['insured', 'cash', 'works', 'round', 'history'] as const)
    assert.deepEqual(completed[field], signed[field])
  assert.deepEqual([...completed.dead].sort(), [...signed.dead].sort())
  for (const p of plots) assert.deepEqual(building(completed, p), building(signed, p))
  const service = district(winterCity('cistern'), 'D5')
  assert.match(service, /Supplied E5/)
  assert.match(service, /Spark stopped/)
  assert.match(service, /!see:16/)
  assert.match(district(s, 'D5'), /!see:10/)
  assert.match(plotHistory(winterCity('vacant'), 'D5')[1], /Left vacant/)
})

test('An address can burn twice, take two different projects and close before the last incident', () => {
  const s = replayFrom(winterCity('timber'), 15)
  run(
    s,
    'reveal',
    'commit',
    'tool:$',
    'plot:E5',
    'commit',
    'next',
    'reveal',
    'tool:H',
    'plot:E5',
    'commit',
    'plot:D5',
    'build:cistern',
    'begin',
  )
  while (!s.result) step(s, s.phase === 'sales' ? 'reveal' : s.phase === 'wave' ? 'commit' : 'next')
  assert.equal(s.round, 23)
  assert.equal(s.cash, -2)
  const history = propertyStages(s, 'D5')
  assert.deepEqual(
    history.map((stage) => stage.moment),
    ['opening', 'burned', 'plan', 'built', 'burned', 'plan', 'built', 'closing'],
  )
  assert.deepEqual(
    history.map((stage) => building(stage.view, 'D5').plate),
    ['city', 'ash', 'proposals', 'homes', 'ash', 'proposals', 'waterworks', 'waterworks'],
  )
  assert.equal(building(history[4]!.view, 'D5').title, 'Cottage ruins')
  assert.deepEqual(propertyTotals(s, 'D5'), { premiums: 1, claims: 3, construction: 6, water: 2 })
  assert.match(closingReport(s), /scene-print insolvent/)
  assert.doesNotMatch(closingReport(s), /scene-print (prosperous|rebuilt)/)
  assert.match(plotHistory(s, 'D5')[1], /Claim · −£3/)
  assert.match(district(s, 'D5'), /Y3 · R7/)
  assert.doesNotMatch(district(s, 'D5'), /Y3 · R8/)
})

test('Changing only one winter order can exchange the two objectives', () => {
  for (const [site, first, second, project, before, after] of [
    ['C5', 'c5gap', 'c5brick', 'brick', 53, 49],
    ['B3', 'b3gap', 'b3cistern', 'cistern', 50, 45],
  ] as const) {
    const a = exampleCity(first),
      b = exampleCity(second)
    assert.deepEqual(a.history.slice(0, 16), b.history.slice(0, 16))
    assert.deepEqual(a.winters[0], b.winters[0])
    assert.deepEqual(b.winters[1]!.projects, { ...a.winters[1]!.projects, [site]: project })
    assert.equal(a.cash, before)
    assert.equal(b.cash, after)
    assert.equal(standing(a), 15)
    assert.equal(standing(b), 16)
    assert.ok(a.won && b.won)
    assert.equal(shortfalls(a).commission, 1)
    assert.equal(shortfalls(b).dividend, 50 - after)
    const orders = (s: State) =>
      s.history.map((r) => [r.sales, r.equipment, r.waves.map((w) => w.moves)])
    assert.deepEqual(orders(a), orders(b))
    assert.match(ending(a, review(a, 20)), /Dividend target met/)
    assert.match(ending(b, review(b, 20)), /Commission target met/)
    assert.ok(folio(b).includes('data-a="?district:' + site + '"'))
    for (const target of ['dividend', 'commission'] as const) {
      const s = tryLot(site, target)
      assert.equal(s.contract, target)
      assert.equal(s.focus, site)
      assert.equal(s.phase, 'winter')
      assert.deepEqual(s.plans, a.winters[1]!.projects)
      assert.throws(() => step(s, 'contract:unrestricted'))
      step(s, 'build:' + project)
      step(s, 'begin')
      assert.equal(s.works[site], project)
    }
    if (site === 'C5') {
      const income = (s: State) => {
        const y = annualAccounts(s, 3)
        return [y.premiums, y.renewals]
      }
      assert.deepEqual(income(a), [73, 31])
      assert.deepEqual(income(b), [72, 32])
      assert.equal(propertyTotals(b, 'C5').premiums, 2)
      assert.deepEqual(
        a.history.map((r) => r.waves),
        b.history.map((r) => r.waves),
      )
    } else {
      assert.deepEqual(
        a.history.map((r) => r.draw),
        b.history.map((r) => r.draw),
      )
      assert.deepEqual(a.insured, b.insured)
      assert.equal(b.insured.includes('B4'), false)
      assert.deepEqual(aftermath(a, a.history[19]!).fallen, ['B4'])
      assert.deepEqual(aftermath(b, b.history[19]!).supplied, [
        { to: 'B4', sources: ['B3'], water: 1, wave: 1 },
      ])
      assert.deepEqual(aftermath(b, b.history[19]!).fallen, [])
      assert.equal(occupied(b), 17)
    }
  }
})
