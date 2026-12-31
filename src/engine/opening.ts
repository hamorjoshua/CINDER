import { initial, step, type Incident } from './index.ts'

// One local observation at a time. The first run includes the sale decision.
// The second isolates the response with the same five cards for every player.
export type Trial = {
  first?: Incident
  prediction?: { spark: string; cart: string }
}
// Export only the visible orders and the two answers. No save slot, seed,
// clock, device identifier or test result is needed to rescore a trial.
export function trialReceipt(trial: Trial, second: Incident) {
  if (!trial.first || !trial.prediction)
    throw new Error('Finish both openings and predictions first.')
  const moves = (entry: Incident) => ({
    sales: entry.sales,
    orders: entry.waves.map((w) => w.moves),
  })
  return {
    protocol: 'cinder-opening-1',
    free: moves(trial.first),
    fixed: moves(second),
    prediction: { spark: trial.prediction.spark, cart: trial.prediction.cart },
  }
}

export function opening(fixed = false, seed = 0) {
  const s = initial(seed, 'drought', 'crosswinds')
  if (fixed) {
    step(s, 'sell:D2')
    step(s, 'reveal')
  }
  return s
}

export function observation(r: Incident) {
  const lost = r.waves.flatMap((w) => [w.demo, ...w.burned]).filter(Boolean)
  const saved = r.waves.flatMap((w) => w.saved).filter((p) => !lost.includes(p))
  const surveyed = r.waves.some((w) => w.moves.some(([c, p]) => c === 'S' && p === 'C3'))
  const pattern = saved.includes('B1') && lost.includes('C2') && lost.includes('C3')
  const match = pattern && surveyed && r.sales.length === 1 && r.sales[0] === 'D2'
  return { lost, saved, surveyed, pattern, match }
}

// Derive the comparison with ordinary legal orders, including the intervening
// sales. Neither branch reaches the first shuffle before drawing in round 3.
export function continuation(source: 'B1' | 'C2', seed = 2) {
  const s = opening(true, seed)
  const first = source === 'B1'
  const actions = [
    'tool:B',
    'plot:' + source,
    'tool:$',
    'plot:' + source,
    'commit',
    'tool:S',
    first ? 'plot:C3' : 'plot:B2',
    'commit',
    'next',
    'sell:D1',
    'sell:E4',
    'reveal',
    'tool:E',
    'plot:E2',
    first ? 'tool:$' : 'tool:W',
    'plot:B4',
    'commit',
    'next',
  ]
  for (const action of actions) step(s, action)
  return s
}

export function consequence(source: 'B1' | 'C2') {
  const s = continuation(source, 0)
  for (const action of ['sell:E5', 'sell:D4', 'reveal']) step(s, action)
  return s
}

// A controlled comparison for the debrief. There is no shuffle before these
// fires. Each company buys one unit every round and keeps all five contracts.
export const noSaleRoutes = {
  save_both: 'Save both',
  leave_C2: 'Lose C2',
  leave_B1: 'Lose B1',
}
export type NoSaleRoute = keyof typeof noSaleRoutes

export function noSaleMap(route: NoSaleRoute, through: 1 | 3, seed = 0) {
  const s = opening(false, seed)
  function wave(...orders: string[]) {
    for (const order of orders) {
      const [card, ...plots] = order.split(' ')
      for (const plot of plots) {
        step(s, 'tool:' + card)
        step(s, 'plot:' + plot)
      }
    }
    step(s, 'commit')
  }

  step(s, 'reveal')
  if (route === 'save_both') wave('E B1', 'B C2', '$ C2')
  else if (route === 'leave_C2') {
    wave('E B1')
    wave('B C3', '$ C3')
  } else {
    wave('E C2')
    wave('B B2', '$ A1')
  }
  if (through === 1) return s

  for (const action of ['next', 'sell:D2', 'sell:D1', 'reveal']) step(s, action)
  wave('W B4 E2', '$ E2')
  for (const action of ['next', 'sell:E4', 'sell:D4', 'reveal']) step(s, action)
  wave('$ B2', route === 'leave_C2' ? 'X A4' : 'X C2')
  while (s.phase === 'wave' && !s.result) wave()
  return s
}
