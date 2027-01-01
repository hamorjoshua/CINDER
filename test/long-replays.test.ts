import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { once } from 'node:events'
import { execFileSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import {
  initial,
  step,
  outlook,
  resume,
  saleLimit,
  winterPreview,
  type Season,
  type State,
  type Works,
  worksAt,
  supply,
  type Winter,
  type Contract,
  shortfalls,
  campaignPassed,
} from '../src/engine/index.ts'
import {
  annualAccounts,
  campaignAccounts,
  lossAt,
  propertyAccount,
  review,
} from '../src/engine/history.ts'
import { continuation, noSaleMap, type NoSaleRoute } from '../src/engine/opening.ts'
import { firstWinter, replayFrom } from '../src/engine/decisions.ts'

type Trace = {
  seed: number
  mode: string
  strategy: string
  contract?: Contract
  accounts?: ReturnType<typeof campaignAccounts>['receipts']
  scores?: { base: boolean; dividend: boolean; commission: boolean }
  season: Season
  rounds: {
    hand: string[]
    sales: string[]
    buy?: string
    cash?: number
    standing?: number
    live?: number
    waves: {
      moves: string[][]
      need: Record<string, number>
      claims: number
      cost: number
      lost: string[]
      burned: string[]
    }[]
  }[]
  winters: Winter[]
  before: { water: number; confidence: number | null; demand: number }[]
  won: boolean
  cash: number
  policies: string[]
  order: string[]
  dead: string[]
  works: Works
  shop: string[]
  pile: string[]
  discard: string[]
  confidence: number | null
  water: number
}
const reload = (s: State) => resume(JSON.parse(JSON.stringify(s)))

function replay(f: Trace, thorough: boolean) {
  const quote = f.strategy.startsWith('quote_')
  const geography = f.strategy === 'save_both' || f.strategy.startsWith('leave_')
  const practice = f.mode === 'drought' && (f.strategy === 'B1' || f.strategy === 'C2')
  let s = initial(f.seed, f.mode, f.season)
  const starts: State[] = []
  for (const [i, r] of f.rounds.entries()) {
    assert.equal(s.phase, 'sales')
    assert.equal(s.round, i + 1)
    if (practice && i === 2) {
      assert.deepEqual(s, continuation(f.strategy === 'B1' ? 'B1' : 'C2', f.seed))
    }
    if (quote && i === 1) {
      assert.deepEqual(s.history[0]!.sales, [f.strategy.slice(-2)])
      assert.deepEqual(s.dead, ['C2', 'C3'])
      assert.deepEqual(s.pile, ['E', 'B2', 'W', 'X', 'E3'])
    }
    if (geography && i === 1) {
      assert.equal(s.cash, 8)
      assert.deepEqual(s.insured, ['C3', 'B2', 'D3', 'E3', 'E1'])
      assert.deepEqual(s.dead, f.strategy === 'save_both' ? [] : [f.strategy.slice(-2)])
      assert.deepEqual(s.pile, ['W', 'C3', 'X', 'E3'])
      assert.deepEqual(s.discard, ['S', 'D3', 'B', 'E1', 'E', 'B2'])
    }
    if (f.before[i]) {
      const b = f.before[i]!
      assert.equal(s.confidence, b.confidence)
      assert.equal(s.water, b.water)
      assert.equal(saleLimit(s), b.demand)
    }
    for (const p of r.sales) step(s, 'sell:' + p)
    if (thorough) starts.push(structuredClone(s))
    step(s, 'reveal')
    assert.deepEqual(s.history.at(-1)!.draw, r.hand)
    for (const [j, w] of r.waves.entries()) {
      for (const [tool, ...targets] of w.moves) {
        for (const p of targets) {
          if (!s.tool) step(s, 'tool:' + tool)
          step(s, 'plot:' + p)
        }
      }
      const plan = outlook(s)
      assert.deepEqual(plan.need, w.need)
      assert.deepEqual([...plan.lost].sort(), w.lost)
      assert.deepEqual([...plan.burned].sort(), w.burned)
      assert.equal(plan.claims, w.claims)
      assert.equal(plan.paid * 2, w.cost)
      if (s.cash >= plan.cost) assert.deepEqual(plan.nextNeed, r.waves[j + 1]?.need || {})
      if (thorough) s = reload(s)
      step(s, 'commit')
    }
    if (thorough && geography && (i === 0 || i === 2)) {
      assert.deepEqual(s, noSaleMap(f.strategy as NoSaleRoute, i === 0 ? 1 : 3, f.seed))
    }
    if (s.phase === 'office' && !s.result) {
      if (r.buy) step(s, 'buy:' + r.buy)
      step(s, 'next')
    }
    if (r.cash !== undefined) {
      assert.equal(s.cash, r.cash)
      assert.equal(s.insured.length, r.live)
      assert.equal(25 - s.dead.length, r.standing)
    }
    if (f.mode === 'campaign' && (s.phase === 'winter' || s.result)) {
      assert.equal(annualAccounts(s, Math.ceil(s.round / 8)).closing, s.cash)
    }
    if (s.phase === 'winter') {
      if (f.contract && i === 7) step(s, 'contract:' + f.contract)
      const winter = f.winters.find((w) => w.after === i + 1)!
      for (const [p, id] of Object.entries(winter.projects)) {
        step(s, 'plot:' + p)
        step(s, 'build:' + id)
      }
      s = reload(s)
      const v = winterPreview(s)
      assert.equal(v.cost, winter.cost)
      assert.deepEqual(v.expired, winter.expired)
      step(s, 'begin')
      assert.equal(s.cash, v.cash)
      assert.deepEqual(s.works, v.works)
      assert.deepEqual(s.insured, v.insured)
      assert.deepEqual(s.dead, v.dead)
    }
  }
  if (practice && f.seed === 2) {
    assert.equal(s.cash, f.strategy === 'B1' ? 11 : 7)
    assert.ok(s.won)
  }
  assert.ok(s.result)
  assert.equal(s.won, f.won)
  assert.equal(s.contract, f.contract ?? 'unrestricted')
  if (f.scores) {
    const base = campaignPassed(s)
    const gap = shortfalls(s)
    assert.deepEqual(
      { base, dividend: base && !gap.dividend, commission: base && !gap.commission },
      f.scores,
    )
    assert.equal(s.won, base && !gap[s.contract])
    const { years, receipts } = campaignAccounts(s)
    assert.deepEqual(receipts, f.accounts)
    assert.equal(years.at(-1)?.closing, f.cash)
  }
  assert.equal(s.cash, f.cash)
  assert.deepEqual(s.insured, f.order)
  assert.deepEqual([...s.dead].sort(), f.dead)
  assert.deepEqual(s.winters, f.winters)
  assert.deepEqual(s.works, f.works)
  assert.deepEqual([...s.shop].sort(), f.shop)
  assert.deepEqual(s.pile, f.pile)
  assert.deepEqual(s.discard, f.discard)
  assert.equal(s.confidence, f.confidence)
  if (s.mode === 'reserve') assert.equal(s.water, f.water)
  if (!thorough) return s
  const final = structuredClone(s)
  for (const [i, r] of f.rounds.entries()) {
    const view = review(s, i + 1)
    assert.deepEqual(view.works, starts[i]!.works)
    if (r.cash !== undefined) {
      assert.equal(view.cash, r.cash)
      assert.equal(view.insured.length, r.live)
      assert.equal(25 - view.dead.length, r.standing)
    }
    const redo = replayFrom(s, i + 1)
    redo.previous = null
    assert.deepEqual(redo, starts[i])
  }
  for (const winter of s.winters) {
    const branch = replayFrom(s, winter.after, true)
    assert.equal(branch.phase, 'winter')
    assert.deepEqual(branch.plans, winter.projects)
    step(branch, 'begin')
    branch.previous = null
    const next = starts[winter.after]!
    assert.deepEqual(branch, { ...next, sales: [] })
  }
  assert.deepEqual(s, final)
  return s
}

const count = Number(process.env.CAMPAIGN_SEEDS || 3)
const first = Number(process.env.CAMPAIGN_START || 0)
async function matchPlays(t: TestContext, perDeal: number, ...flags: string[]) {
  assert.ok(Number.isSafeInteger(count) && count > 0)
  assert.ok(Number.isSafeInteger(first) && first >= 0 && first + count <= 2 ** 32)
  const child = spawn(
    'python3',
    ['scripts/long_replays.py', '--count', String(count), '--start', String(first), ...flags],
    {
      cwd: new URL('..', import.meta.url),
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  )
  const closed = once(child, 'close')
  t.after(() => {
    child.kill()
  })
  let plays = 0
  for await (const line of createInterface({ input: child.stdout })) {
    const trace: Trace = JSON.parse(line)
    try {
      assert.equal(trace.seed, first + Math.floor(plays / perDeal))
      replay(trace, trace.seed < first + 3 || trace.seed % 100 === 0)
    } catch (error) {
      throw new Error([trace.seed, trace.mode, trace.season, trace.strategy].join(' '), {
        cause: error,
      })
    }
    plays++
    if (plays % (500 * perDeal) === 0) t.diagnostic(`Matched ${plays} plays.`)
  }
  assert.equal((await closed)[0], 0)
  assert.equal(plays, perDeal * count)
}

test(`Python and TypeScript agree on ${count * 17} campaigns and single-season experiments`, (t) =>
  matchPlays(t, 17))
test(`Python and TypeScript agree on ${count * 6} contract campaigns and controls`, (t) =>
  matchPlays(t, 6, '--contracts'))
test(`Python and TypeScript agree on ${count * 3} equal-cost Drought openings`, (t) =>
  matchPlays(t, 3, '--geography'))
test(`Python and TypeScript agree on ${count * 10} alternative first sales`, (t) =>
  matchPlays(t, 10, '--quotes'))

function winterPaths(): Trace[] {
  const data = execFileSync('python3', ['scripts/long_replays.py', '--winter'], {
    cwd: new URL('..', import.meta.url),
    encoding: 'utf8',
  })
  return data
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
}

test('Each D5 decision from the recorded winter has a legal winning continuation', () => {
  const balances: Record<string, number> = {}
  const start = firstWinter()
  for (const trace of winterPaths()) {
    assert.equal(trace.seed, start.rng.seed)
    assert.deepEqual(
      trace.rounds.slice(0, 8).map((r) => r.hand),
      start.history.map((r) => r.draw),
    )
    assert.equal(trace.rounds[7]!.cash, start.cash)
    assert.ok(trace.won)
    assert.deepEqual(
      trace.winters[0]!.projects,
      trace.strategy === 'vacant' ? {} : { D5: trace.strategy },
    )
    assert.equal(trace.rounds.length, 24)
    replay(trace, true)
    balances[trace.strategy] = trace.cash
  }
  assert.deepEqual(balances, {
    vacant: 52,
    timber: 41,
    brick: 45,
    warehouse: 48,
    square: 51,
    cistern: 53,
  })
})

test('A cottage can earn income, burn again and become a permanent cistern at the same address', () => {
  const original = replay(winterPaths().find((t) => t.strategy === 'timber')!, true)
  const s = replayFrom(original, 15)
  const play = (...orders: string[]) => orders.forEach((order) => step(s, order))
  assert.equal(worksAt(s, 8).D5, undefined)
  assert.equal(worksAt(s, 9).D5, 'timber')
  const paid = s.history[13]!
  assert.equal(propertyAccount(s, paid, 'D5').premium, 1)
  play('reveal', 'commit')
  assert.equal(lossAt(s, 'D5')?.round, 15)
  assert.equal(propertyAccount(s, s.history[14]!, 'D5').claim, 3)
  play('tool:$', 'plot:E5', 'commit', 'next', 'reveal', 'tool:H', 'plot:E5', 'commit')
  assert.equal(s.phase, 'winter')
  const remaining = s.cash
  play('plot:D5', 'build:cistern', 'begin')
  assert.equal(s.cash, remaining - 5)
  assert.equal(s.round, 17)
  assert.equal(worksAt(s, 15).D5, 'timber')
  assert.equal(worksAt(s, 17).D5, 'cistern')
  assert.equal(propertyAccount(s, paid, 'D5').premium, 1)
  assert.ok(s.dead.includes('D5'))
  assert.ok(![...s.pile, ...s.discard, ...s.insured].includes('D5'))
  assert.equal(supply('E5', s.works), 1)
  assert.equal(annualAccounts(s, 2).closing, remaining)
})
