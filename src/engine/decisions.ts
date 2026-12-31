import data from './decisions.json' with { type: 'json' }
import cities from './cities.json' with { type: 'json' }
import {
  initial,
  step,
  worksAt,
  type Season,
  type State,
  type Works,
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
function playRound(s: State, waves: string[][][], buy = '', projects?: Works, edit = false) {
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

type RecordedOrders = { sales: string; waves: string[][]; buy?: string }
export type Example = keyof typeof cities.plans
export const examples: Record<Example, string> = { warehouse: 'Warehouses', public: 'Public works' }

// Both maps are playable histories. The record contains only issued orders,
// never precomputed city snapshots or an edited balance.
function playCity(id: Example) {
  const s = initial(cities.seed, 'campaign')
  const { projects, rounds } = cities.plans[id]
  const orders: RecordedOrders[] = [...cities.first, ...rounds]
  for (const r of orders) {
    for (const p of r.sales.split(' ').filter(Boolean)) step(s, 'sell:' + p)
    playRound(
      s,
      r.waves.map((w) => w.map((m) => m.split(' '))),
      r.buy,
      projects[s.winters.length] as Works | undefined,
    )
  }
  return s
}

export function exampleCity(id: Example) {
  const s = playCity(id)
  const other = playCity(id === 'public' ? 'warehouse' : 'public')
  s.previous = { ...comparison(other, 1), example: id }
  return s
}
