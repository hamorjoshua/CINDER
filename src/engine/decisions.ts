import data from './decisions.json' with { type: 'json' }
import { initial, step, type Season, type State } from './index.ts'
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
function playRound(s: State, waves: string[][][], buy = '') {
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
  if (buy) step(s, 'buy:' + buy)
  step(s, 'next')
}

export function decision(seed: string) {
  const { season, rounds } = decisions[seed]!
  const s = initial(Number(seed), 'standard', season)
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

export const canReplay = (s: State) =>
  Boolean(s.result && s.history.length === s.round && !s.history.some((r) => r.partial))

// Only a completed run can be replayed. Keep the selected sales editable,
// and just one previous set of public outcomes for a round-by-round comparison.
export function replayFrom(final: State, round: number) {
  if (!canReplay(final) || !final.history.some((r) => r.round === round))
    throw new Error('A complete record is needed for replay.')
  const s = initial(final.rng.seed, final.mode, final.season)
  for (const r of final.history) {
    for (const p of r.sales) step(s, 'sell:' + p)
    if (r.round === round) break
    playRound(
      s,
      r.waves.map((w) => w.moves),
      r.equipment,
    )
  }
  s.previous = {
    from: round,
    rounds: final.history.slice(round - 1).map((r) => {
      const { dead, insured } = aftermath(final, r)
      return { round: r.round, cash: r.cash, policies: insured.length, dead }
    }),
  }
  return s
}
