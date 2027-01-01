import type { Example } from './decisions.ts'
import { base, check, toggle, shuffle } from './random.ts'
import {
  forecast,
  inspection,
  inspectionDue,
  lastRound,
  roundLabel,
  waterAllowance,
  type Season,
} from './calendar.ts'
import {
  adjacent,
  claim,
  combined,
  kindAt,
  map,
  needs,
  rate,
  routes,
  saleable,
  type Works,
} from './city.ts'
import { beginYear, planProject, type Use, type Winter } from './winter.ts'
import { contractNames, shortfalls, targets, type Contract } from './contracts.ts'
import { confidenceChange, confidenceRules, saleLimit } from './experiments.ts'

export * from './calendar.ts'
export * from './city.ts'
export * from './winter.ts'
export * from './contracts.ts'
export * from './experiments.ts'

export const card: Record<string, string> = {
  S: 'Surveyor',
  B: 'Brigade',
  E: 'Engine',
  W: 'Water cart',
  X: 'Demolition',
  I: 'Cistern',
  R: 'Reserve engine',
  H: '2nd brigade',
  K: '2nd surveyor',
  $: 'Emergency',
}
export const price: Record<string, number> = { I: 5, R: 4, H: 3, K: 3 }
export const effect: Record<string, string> = {
  S: 'Reduce a lost policy’s claim by £2.',
  B: 'One water on one threat.',
  E: 'Two water on one threat.',
  W: 'One water each on up to two different threats.',
  X: 'Clear one threat. It still costs a claim but sends no heat.',
  I: 'Place on any building. Use one water there or next door every wave.',
  R: 'Two water on one threat.',
  H: 'One water on one threat.',
  K: 'Reduce another claim by £2. One surveyor per loss.',
  $: 'One water anywhere for £2.',
}
// This is public history only. No deck order or random state is copied into it.
export type WaveRecord = {
  wave: number
  moves: string[][]
  saved: string[]
  burned: string[]
  demo: string
  claims: number
  paid: number
}
export type Incident = {
  round: number
  sales: string[]
  draw: string[]
  insured: string[]
  dead: string[]
  cash: number
  equipment: string
  waves: WaveRecord[]
  partial?: boolean
  unpaid?: boolean
  confidence?: number
  reserve?: number
}
export type PreviousRun = {
  example?: Example
  from: number
  rounds: { round: number; dead: string[]; cash: number; policies: number; works?: Works }[]
}
export function initial(seed: number, mode = 'standard', season: Season = 'original') {
  return {
    ...base(seed, mode),
    season: mode === 'campaign' ? ('crosswinds' as Season) : season,
    works: {} as Works,
    winters: [] as Winter[],
    plans: {} as Works,
    alternatives: {} as Record<string, Use>,
    contract: 'unrestricted' as Contract,
    confidence: mode === 'confidence' ? confidenceRules.initial : null,
    history: [] as Incident[],
    previous: null as PreviousRun | null,
    round: 1,
    cash: 8,
    phase: 'sales',
    insured: 'C3 B2 D3 E3 E1'.split(' '),
    dead: [] as string[],
    pile: 'S D3 B E1 E B2 W C3 X E3'.split(' '),
    discard: [] as string[],
    hand: [] as string[],
    shop: [...'IRHK'],
    sales: [] as string[],
    buy: '',
    focus: '',
    tool: '',
    wave: 0,
    water: waterAllowance(mode),
    heat: {} as Record<string, number>,
    moves: [] as string[][],
    site: '',
    placed: '',
    crews: [] as string[],
    summary: '',
  }
}
export type State = ReturnType<typeof initial>
export function ignition(s: State) {
  return Object.fromEntries(
    forecast(s)[2]
      .split(' ')
      .filter((p) => !s.dead.includes(p))
      .map((p) => [p, 2]),
  )
}
function incident(s: State) {
  const last = s.history.at(-1)
  if (last?.round === s.round) return last
  const entry: Incident = {
    round: s.round,
    sales: [...s.sales],
    draw: [...s.hand],
    insured: [...s.insured],
    dead: [...s.dead],
    cash: s.cash,
    equipment: '',
    waves: [],
    ...(s.mode === 'reserve' ? { reserve: s.water } : {}),
    ...(s.confidence !== null ? { confidence: s.confidence } : {}),
  }
  s.history.push(entry)
  return entry
}
// Keep in-progress v1 deals (and their undo frames) on the original schedule.
// If resuming mid-fire, start the record at the next uncommitted wave.
export function resume(s: State) {
  s.season ??= 'original'
  s.history ??= []
  s.works ??= {}
  s.winters ??= []
  s.plans ??= {}
  s.alternatives ??= {}
  s.contract ??= 'unrestricted'
  s.confidence ??= null
  if (!s.result && s.phase === 'wave' && s.history.at(-1)?.round !== s.round)
    incident(s).partial = true
  return s
}
export function projection(s: State) {
  const need = needs(s.heat, s.works)
  const drops: Record<string, number> = {}
  let demo = '',
    paid = 0
  const cuts: string[] = []
  for (const [k, ...targets] of s.moves) {
    if (k === 'X') demo = targets[0]!
    else if (k === 'S' || k === 'K') cuts.push(targets[0]!)
    else {
      if (k === '$') paid++
      for (const p of targets) drops[p] = (drops[p] || 0) + (k === 'R' || k === 'E' ? 2 : 1)
    }
  }
  const burned = Object.keys(need).filter((p) => p !== demo && (drops[p] || 0) < need[p]!)
  const lost = demo ? [demo, ...burned] : burned
  const payouts: Record<string, number> = {}
  for (const p of lost)
    if (s.insured.includes(p)) payouts[p] = claim[kindAt(p, s.works)]! - (cuts.includes(p) ? 2 : 0)
  const claims = Object.values(payouts).reduce((sum, n) => sum + n, 0)
  const [wind, waves] = forecast(s)
  const paths = s.wave < waves ? routes(burned, wind) : []
  const next = combined(paths, [...s.dead, ...lost])
  return {
    need,
    drops,
    burned,
    lost,
    payouts,
    claims,
    demo,
    paid,
    cuts,
    paths,
    next,
    cost: claims + paid * 2,
  }
}
// While quoting, show the risk if every ignition burns. During dispatch
// compare the actual orders with doing nothing in this wave, not the last tap.
export function outlook(s: State) {
  const wave = s.phase === 'sales' ? { ...s, wave: 1, heat: ignition(s), moves: [] } : s
  const plan = projection(wave)
  const next = needs(plan.next, s.works)
  const before = wave.moves.length ? needs(projection({ ...wave, moves: [] }).next, s.works) : next
  const eased = Object.keys(before).filter((p) => (next[p] || 0) < before[p]!)
  const blocked = [...s.dead, plan.demo]
  const paths = plan.paths.filter((r) => next[r.to])
  const stops = plan.paths.filter((r) => blocked.includes(r.to))
  return { ...plan, paths, stops, nextNeed: next, before, eased }
}
function allocate(s: State, p: string) {
  const k = s.tool
  const v = projection(s)
  check(k && (s.crews.includes(k) || k === '$'), 'Select a response first.')
  if (k === 'I' && !s.site && !s.placed) {
    check(Object.hasOwn(map, p) && !s.dead.includes(p), 'Place the cistern on a standing building.')
    s.placed = p
    return
  }
  check(v.need[p], 'Select a threatened building.')
  if (k === 'I') {
    const site = s.site || s.placed
    check(p === site || adjacent(site, p), 'The cistern supplies its own plot or a neighbor.')
  }
  if (k === '$')
    check(v.paid < s.water && s.cash >= 2 * (v.paid + 1), 'Emergency water is exhausted.')
  if (k === 'S' || k === 'K')
    check(
      v.lost.includes(p) && s.insured.includes(p) && !v.cuts.includes(p),
      'Choose an insured loss with no surveyor.',
    )
  const old = s.moves.find((m) => m[0] === k)
  if (k === 'W' && old) {
    check(old.length === 2 && !old.includes(p), 'The cart needs two distinct threats.')
    old.push(p)
  } else {
    check(k === '$' || !old, 'That response is assigned.')
    s.moves.push([k, p])
  }
  s.tool = ''
}
export function officeBalance(cash: number, live: number) {
  const renew = Math.floor(live / 3)
  return { renew, balance: cash + renew - 6 }
}
function office(s: State) {
  const live = s.insured.length
  const { renew, balance } = officeBalance(s.cash, live)
  s.cash = balance
  incident(s).cash = s.cash
  s.summary = `£${renew} renewals less £6 overhead. ${live} live policies and ${25 - s.dead.length} buildings standing.`
  if (s.confidence !== null) {
    const change = confidenceChange(s)
    s.confidence = change.after
    incident(s).confidence = s.confidence
    s.summary += ' Confidence ' + change.before + ' → ' + change.after + '.'
  }
  s.log.push(roundLabel(s) + ' · ' + s.summary + ' Balance £' + s.cash + '.')
  if (s.cash < 0) s.result = 'The office could not meet its expenses.'
  else if (inspectionDue(s) && live < inspection(s))
    s.result = `Inspection failed. You needed ${inspection(s)} policies and held ${live}.`
  else if (s.round === lastRound(s) && s.mode === 'campaign' && shortfalls(s)[s.contract]) {
    const gap = shortfalls(s)[s.contract]
    s.result =
      'All inspections passed. ' +
      (s.contract === 'dividend'
        ? `The company closed £${gap} short of the £${targets.dividend} dividend.`
        : `The Commission needed ${targets.commission} buildings. ${targets.commission - gap} stood at closing.`)
  } else if (s.round === lastRound(s)) {
    s.won = s.mode !== 'charter' || s.dead.length <= 9
    s.result = s.won
      ? s.summary
      : `Only ${25 - s.dead.length} buildings survived. The charter requires 16.`
  }
  s.discard.push(...s.hand)
  s.hand = []
  s.crews = []
  s.phase = !s.result && s.mode === 'campaign' && s.round % 8 === 0 ? 'winter' : 'office'
  if (s.phase === 'winter') s.focus = ''
  s.heat = {}
}
function reveal(s: State) {
  s.cash -= s.sales.length
  s.insured.push(...s.sales)
  s.hand = [...s.sales]
  let count = s.sales.length
  while (count < 3 && (s.pile.length || s.discard.length)) {
    if (!s.pile.length) {
      shuffle(s.discard, s.rng)
      s.pile = s.discard
      s.discard = []
    }
    const c = s.pile.shift()!
    s.hand.push(c)
    if (c in map) count++
  }
  const premium = s.hand.reduce((v, c) => v + (rate[kindAt(c, s.works)] || 0), 0)
  s.cash += premium
  s.log.push(
    `${roundLabel(s)} · Wrote ${s.sales.join(', ') || 'no policies'}. Drew ${s.hand.join(' ')}. Premiums £${premium}.`,
  )
  s.crews = s.hand.filter((c) => c in card)
  incident(s)
  s.sales = []
  s.focus = ''
  s.wave = 1
  s.phase = 'wave'
  s.lock++
  s.heat = ignition(s)
  if (!Object.keys(needs(s.heat, s.works)).length) office(s)
}
function commit(s: State) {
  const v = projection(s)
  check(
    !s.placed || s.moves.some((m) => m[0] === 'I'),
    'Assign the cistern’s water or clear its placement.',
  )
  check(
    v.cuts.every((p) => v.lost.includes(p)),
    'A surveyor is assigned to a saved building. Clear or undo the assignment.',
  )
  const record = incident(s)
  s.water -= v.paid
  s.cash -= v.cost
  record.cash = s.cash
  if (s.mode === 'reserve') record.reserve = s.water
  // The cart's second assignment is folded into its first. Replay surveys
  // after water and demolition so their targets are the final insured losses.
  const survey = (m: string[]) => Number(m[0] === 'S' || m[0] === 'K')
  record.waves.push({
    wave: s.wave,
    // Record the first cistern placement as well as its water target.
    moves: s.moves
      .map((m) => (m[0] === 'I' && s.placed ? ['I', s.placed, m[1]!] : m))
      .sort((a, b) => survey(a) - survey(b)),
    saved: Object.keys(v.need).filter((p) => !v.lost.includes(p)),
    burned: v.burned,
    demo: v.demo,
    claims: v.claims,
    paid: v.paid,
  })
  s.dead.push(...v.lost)
  const survivor = (c: string) => !v.lost.includes(c)
  const covered = v.lost.filter((p) => s.insured.includes(p)),
    uninsured = v.lost.filter((p) => !s.insured.includes(p))
  s.insured = s.insured.filter(survivor)
  s.hand = s.hand.filter(survivor)
  s.pile = s.pile.filter(survivor)
  s.discard = s.discard.filter(survivor)
  if (s.moves.length)
    s.log.push(
      'Response · ' +
        s.moves.map(([c, ...targets]) => card[c!] + ' → ' + targets.join(' + ')).join(', ') +
        '.',
    )
  s.log.push(
    `${roundLabel(s)}, wave ${s.wave} · Insured losses ${covered.join(', ') || 'none'}. Uninsured losses ${uninsured.join(', ') || 'none'}. ${v.demo ? 'Demolished ' + v.demo + '. ' : ''}Claims £${v.claims} · Water £${2 * v.paid}.`,
  )
  s.crews = s.crews.filter((c) => c === 'I' || !s.moves.some((m) => m[0] === c))
  s.site = s.site || s.placed
  s.placed = ''
  s.moves = []
  s.tool = ''
  s.focus = ''
  s.lock++
  s.heat = v.next
  if (s.cash < 0) {
    record.unpaid = true
    s.result = 'You could not pay the immediate fire costs.'
  } else if (!Object.keys(needs(v.next, s.works)).length) office(s)
  else s.wave++
}
export function step(s: State, action: string) {
  check(!s.result, 'The season has ended.')
  const [verb, id = ''] = action.split(':')
  if (verb === 'plot' && Object.hasOwn(map, id)) {
    s.focus = (s.phase === 'sales' || s.phase === 'winter') && s.focus === id ? '' : id
    if (s.phase === 'wave' && s.tool) allocate(s, id)
    return
  }
  if (s.phase === 'sales') {
    if (verb === 'sell' && saleable(s, id)) {
      toggle(s.sales, id, Math.min(saleLimit(s), s.cash))
      return
    }
    if (verb === 'reveal') return reveal(s)
  } else if (s.phase === 'wave') {
    if (verb === 'tool' && (s.crews.includes(id) || id === '$')) {
      s.tool = s.tool === id ? '' : id
      return
    }
    if (verb === 'clear') {
      s.tool = ''
      s.moves = []
      s.placed = ''
      return
    }
    if (verb === 'commit') return commit(s)
  } else if (s.phase === 'winter') {
    if (verb === 'contract') {
      check(
        s.mode === 'campaign' && s.round === 8 && !s.winters.length,
        'Choose a contract in the first winter only.',
      )
      check(Object.hasOwn(contractNames, id), 'Unknown campaign contract.')
      s.contract = id as Contract
      return
    }
    if (verb === 'build') return planProject(s, id)
    if (verb === 'begin') return beginYear(s)
  } else if (s.phase === 'office') {
    if (verb === 'buy' && s.shop.includes(id) && s.cash >= price[id]!) {
      s.buy = s.buy === id ? '' : id
      return
    }
    if (verb === 'next') {
      if (s.buy) {
        s.cash -= price[s.buy]!
        const record = s.history.at(-1)
        if (record?.round === s.round) {
          record.equipment = s.buy
          record.cash = s.cash
        }
        s.pile.unshift(s.buy)
        s.shop = s.shop.filter((c) => c !== s.buy)
        s.log.push(`Bought ${card[s.buy]} for £${price[s.buy]}.`)
      }
      s.phase = 'sales'
      s.round++
      s.buy = ''
      s.site = ''
      s.wave = 0
      s.focus = ''
      if (s.mode !== 'reserve') s.water = waterAllowance(s.mode)
      s.lock++
      return
    }
  }
  throw new Error('That choice is unavailable.')
}
