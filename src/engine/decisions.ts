import data from './decisions.json' with { type: 'json' }
import cities from './cities.json' with { type: 'json' }
import orders from './commission-orders.json' with { type: 'json' }
import {
  initial,
  step,
  worksAt,
  type Use,
  type Contract,
  type Season,
  type State,
  type PreviousRun,
} from './index.ts'
import { aftermath } from './history.ts'

type Decision = {
  season: Season
  title: string
  brief: string
  rounds: { sales: string; waves?: string[][]; buy?: string }[]
}
export const decisions = data as Record<string, Decision>

// Replay only the player's orders. The ordinary engine supplies every draw,
// cash balance and prior firebreak, including incidents with no live sparks.
function playRound(
  s: State,
  waves: string[][][],
  buy = '',
  projects?: Partial<Record<string, string>>,
  edit = false,
  contract?: Contract,
) {
  step(s, 'reveal')
  for (const orders of waves) {
    for (const [card, ...targets] of orders) {
      for (const p of targets) {
        if (!s.tool) step(s, 'tool:' + card)
        step(s, 'plot:' + p)
      }
    }
    step(s, 'commit')
  }
  if (s.result) return
  if (s.phase === 'winter') {
    if (!projects) throw new Error('Missing winter record.')
    if (s.round === 8 && contract) step(s, 'contract:' + contract)
    for (const [plot, id] of Object.entries(projects)) {
      step(s, 'plot:' + plot)
      step(s, 'build:' + id)
    }
    s.focus = ''
    if (!edit) step(s, 'begin')
    return
  }
  if (buy) step(s, 'buy:' + buy)
  step(s, 'next')
}

function recordedDraw(seed: string, mode: string) {
  const { season, rounds } = decisions[seed]!
  const s = initial(Number(seed), mode, season)
  for (const { sales, waves, buy } of rounds) {
    for (const p of sales.split(' ').filter(Boolean)) step(s, 'sell:' + p)
    if (!waves) {
      step(s, 'reveal')
      break
    }
    playRound(
      s,
      waves.map((w) => w.map((m) => m.split(' '))),
      buy,
    )
  }
  return s
}

export const decision = (seed: string) => recordedDraw(seed, 'standard')

// A playable first winter, reached by real orders on the published deal.
// Policy losses, the remaining deck and random stream are all reproducible.
export function firstWinter() {
  const s = recordedDraw('16', 'campaign')
  for (const order of ['tool:$', 'plot:E5', 'commit', 'tool:$', 'plot:C3', 'commit', 'commit'])
    step(s, order)
  return s
}

export const canReplay = (s: State) =>
  Boolean(s.result && s.history.length === s.round && !s.history.some((r) => r.partial))

// Only a completed run can be replayed. Keep the selected sales editable,
// and just one previous set of public outcomes for a round-by-round comparison.
export function replayFrom(final: State, round: number, editWinter = false) {
  if (editWinter && !final.winters.some((w) => w.after === round))
    throw new Error('No winter followed this round.')
  if (!canReplay(final) || !final.history.some((r) => r.round === round))
    throw new Error('A complete record is needed for replay.')
  const s = initial(final.rng.seed, final.mode, final.season)
  for (const r of final.history) {
    for (const p of r.sales) step(s, 'sell:' + p)
    if (r.round === round && !editWinter) break
    playRound(
      s,
      r.waves.map((w) => w.moves),
      r.equipment,
      final.winters.find((w) => w.after === r.round)?.projects,
      editWinter && r.round === round,
      final.contract,
    )
    if (r.round === round) break
  }
  const from = editWinter ? round + 1 : round
  s.previous = comparison(final, from)
  return s
}

function comparison(final: State, from: number): PreviousRun {
  return {
    from,
    rounds: final.history.slice(from - 1).map((r) => {
      const { dead, insured } = aftermath(final, r)
      return {
        round: r.round,
        cash: r.cash,
        policies: insured.length,
        dead,
        works: worksAt(final, r.round),
      }
    }),
  }
}

export type RecordedOrders = { sales: string; waves: string[][]; buy?: string }
export const examples = {
  warehouse: 'Warehouses',
  public: 'Public works',
  dividend: 'Dividend',
  commission: 'Commission',
  c5gap: 'C5 vacant',
  c5brick: 'C5 brick',
  b3gap: 'B3 vacant',
  b3cistern: 'B3 cistern',
}
export type Example = keyof typeof examples
export type LotCase = keyof typeof orders.lots
export const pairFor = (id: Example): Example[] => {
  if (id === 'warehouse' || id === 'public') return ['warehouse', 'public']
  if (id === 'c5gap' || id === 'c5brick') return ['c5gap', 'c5brick']
  if (id === 'b3gap' || id === 'b3cistern') return ['b3gap', 'b3cistern']
  return ['dividend', 'commission']
}

export const caseAddress = (id?: Example) => {
  if (id === 'c5gap' || id === 'c5brick') return 'C5'
  if (id === 'b3gap' || id === 'b3cistern') return 'B3'
}

export function continueCity(
  s: State,
  rounds: RecordedOrders[],
  projects: Partial<Record<string, string>>[],
  contract?: Contract,
) {
  for (const r of rounds) {
    for (const p of r.sales.split(' ').filter(Boolean)) step(s, 'sell:' + p)
    playRound(
      s,
      r.waves.map((w) => w.map((m) => m.split(' '))),
      r.buy,
      projects[s.winters.length],
      false,
      contract,
    )
  }
  return s
}

// The two versions of a lot share the entire sequence of sales, purchases
// and responses. The single changed order can still alter future draws.
function singleOrder(site: LotCase, build: boolean, contract?: Contract) {
  const { seed, rounds, projects, project } = orders.lots[site]
  const plans = projects.map((plan, i) => (i === 1 && build ? { ...plan, [site]: project } : plan))
  return continueCity(initial(seed, 'campaign'), rounds, plans, contract)
}

export function tryLot(site: LotCase, contract: Contract) {
  // Select a company that actually signed those terms in winter one. Stop
  // before the second signing with the plans editable, including this gap.
  const s = replayFrom(singleOrder(site, false, contract), 16, true)
  step(s, 'plot:' + site)
  return s
}

function playCity(id: Example) {
  if (id === 'c5gap' || id === 'c5brick') return singleOrder('C5', id === 'c5brick')
  if (id === 'b3gap' || id === 'b3cistern') return singleOrder('B3', id === 'b3cistern')
  const s = initial(cities.seed, 'campaign')
  const plan = { ...cities.plans, ...orders.contracts }[id]
  const contract = id === 'dividend' || id === 'commission' ? id : undefined
  return continueCity(s, [...cities.first, ...plan.rounds], plan.projects, contract)
}

export function exampleCity(id: Example) {
  const s = playCity(id)
  const other = playCity(pairFor(id).find((other) => other !== id)!)
  s.previous = { ...comparison(other, 1), example: id }
  return s
}

// These are complete sequential campaigns with actual draws and dispatches.
// Only D5 changes at the first signing. The same planner adapts from there.
export function winterCity(use: Use) {
  const s = firstWinter()
  const { projects, rounds } = orders.winter[use]
  if (use !== 'vacant') {
    step(s, 'plot:D5')
    step(s, 'build:' + use)
  }
  step(s, 'begin')
  return continueCity(s, rounds, projects)
}

// Stop just before the final £2 order in the warehouse replay. The player
// still has the same hand and may clear and replace any assignment.
export function warehouseCall() {
  const s = replayFrom(winterCity('warehouse'), 10)
  for (const order of ['reveal', 'tool:H', 'plot:D5', 'tool:$', 'plot:C1']) step(s, order)
  return s
}

// Crosswinds and Original have already shaped this street. Both winter
// plans are fixed. No quotes or crew orders precede the choice in High Summer.
export function twoWaterOrders() {
  const { seed, projects, rounds } = orders.dispatch
  const s = continueCity(initial(seed, 'campaign'), rounds, projects, 'dividend')
  step(s, 'reveal')
  return s
}

export function firstWaveResponses() {
  const fire = twoWaterOrders()
  return [
    ['C5', 'D3'],
    ['B4', 'C5'],
    ['B4', 'D3'],
  ].map((sites) => {
    const s = structuredClone(fire)
    for (const p of sites) {
      step(s, 'tool:$')
      step(s, 'plot:' + p)
    }
    while (s.phase === 'wave' && !s.result) step(s, 'commit')
    const { waves } = s.history.at(-1)!
    return {
      sites,
      burned: waves.map((w) => w.burned),
      claims: waves.reduce((sum, w) => sum + w.claims, 0),
      cash: s.cash,
    }
  })
}
