import schedules from './seasons.json' with { type: 'json' }
import { base, check, toggle, shuffle } from './random.ts'

export const columns = 'ABCDE'
export const plots = Array.from(
  { length: 25 },
  (_, i) => columns[i % 5] + String(1 + Math.floor(i / 5)),
)
export const map: Record<string, string> = Object.fromEntries(
  plots.map((p, i) => [p, 'CYBTBBBCYCYCCTTCBYBBBYCCT'[i]!]),
)
export const kind: Record<string, string> = { C: 'Cottage', B: 'Brick', Y: 'Yard', T: 'Terrace' }
export const rate: Record<string, number> = { C: 1, B: 2, Y: 3, T: 3 },
  claim: Record<string, number> = { C: 3, B: 5, Y: 8, T: 9 }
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
export type Season = keyof typeof schedules
export const seasons: Record<Season, string> = { original: 'Original', crosswinds: 'Crosswinds' }
type Forecast = [wind: string, waves: number, sparks: string]
export const forecasts = schedules as Record<Season, Forecast[]>
export const schedule = forecasts.original
export const winds: Record<string, string> = { East: '→', West: '←', South: '↓', North: '↑' }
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
}
export type PreviousRun = {
  from: number
  rounds: { round: number; dead: string[]; cash: number; policies: number }[]
}
export function initial(seed: number, mode = 'standard', season: Season = 'original') {
  return {
    ...base(seed, mode),
    season,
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
    water: mode === 'drought' ? 1 : 2,
    heat: {} as Record<string, number>,
    moves: [] as string[][],
    site: '',
    placed: '',
    crews: [] as string[],
    summary: '',
  }
}
export type State = ReturnType<typeof initial>
export const forecast = (s: State) => forecasts[s.season][s.round - 1]!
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
  }
  s.history.push(entry)
  return entry
}
// Keep in-progress v1 deals (and their undo frames) on the original schedule.
// If resuming mid-fire, start the record at the next uncommitted wave.
export function resume(s: State) {
  s.season ??= 'original'
  s.history ??= []
  if (!s.result && s.phase === 'wave' && s.history.at(-1)?.round !== s.round)
    incident(s).partial = true
  return s
}
export const inspection = (s: State) => 4 + Math.ceil(s.round / 2) * 2
const dirs: Record<string, [number, number]> = {
  North: [0, -1],
  East: [1, 0],
  South: [0, 1],
  West: [-1, 0],
}
function neighbor(p: string, d: string) {
  const [x, y] = dirs[d]!
  return (columns[columns.indexOf(p[0]!) + x] || '-') + String(Number(p[1]) + y)
}
const adjacent = (p: string, q: string) => Object.keys(dirs).some((d) => neighbor(p, d) === q)
export function saleable(s: State, p: string) {
  return (
    p in map &&
    !s.dead.includes(p) &&
    !s.insured.includes(p) &&
    (!s.insured.length || s.insured.some((q) => adjacent(p, q)))
  )
}
export const resistance = (p: string) => Number('BT'.includes(map[p]!))
export function needs(heat: Record<string, number>) {
  const need: Record<string, number> = {}
  for (const [p, value] of Object.entries(heat))
    if (value > resistance(p)) need[p] = value - resistance(p)
  return need
}
export type Route = { from: string; to: string; heat: number }
// Keep the individual hits for the illustrated arrows, including those stopped
// at a firebreak. The rules sum only hits on surviving plots.
export function routes(burned: string[], wind: string) {
  const paths: Route[] = []
  for (const p of burned)
    for (const d of Object.keys(dirs)) {
      const q = neighbor(p, d)
      if (!(q in map)) continue
      const crossing = (p[0] === 'C' && q[0] === 'D') || (p[0] === 'D' && q[0] === 'C')
      if (crossing && p[1] !== '3') continue
      const [x, y] = dirs[d]!,
        [wx, wy] = dirs[wind]!
      const dot = x * wx + y * wy
      if (dot >= 0) paths.push({ from: p, to: q, heat: 1 + dot })
    }
  return paths
}
function combined(paths: Route[], dead: string[]) {
  const heat: Record<string, number> = {}
  for (const { to, heat: n } of paths) if (!dead.includes(to)) heat[to] = (heat[to] || 0) + n
  return heat
}
export function spread(burned: string[], dead: string[], wind: string) {
  return combined(routes(burned, wind), dead)
}
export function projection(s: State) {
  const need = needs(s.heat)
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
    if (s.insured.includes(p)) payouts[p] = claim[map[p]!]! - (cuts.includes(p) ? 2 : 0)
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
  const next = needs(plan.next)
  const before = wave.moves.length ? needs(projection({ ...wave, moves: [] }).next) : next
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
    check(p in map && !s.dead.includes(p), 'Place the cistern on a standing building.')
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
  s.log.push('Round ' + s.round + ' · ' + s.summary + ' Balance £' + s.cash + '.')
  if (s.cash < 0) s.result = 'The office could not meet its expenses.'
  else if (s.round % 2 === 0 && live < inspection(s))
    s.result = `Inspection failed. You needed ${inspection(s)} policies and held ${live}.`
  else if (s.round === 8) {
    s.won = s.mode !== 'charter' || s.dead.length <= 9
    s.result = s.won
      ? s.summary
      : `Only ${25 - s.dead.length} buildings survived. The charter requires 16.`
  }
  s.discard.push(...s.hand)
  s.hand = []
  s.crews = []
  s.phase = 'office'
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
  const premium = s.hand.reduce((v, c) => v + (rate[map[c]!] || 0), 0)
  s.cash += premium
  s.log.push(
    `Round ${s.round} · Wrote ${s.sales.join(', ') || 'no policies'}. Drew ${s.hand.join(' ')}. Premiums £${premium}.`,
  )
  s.crews = s.hand.filter((c) => c in card)
  incident(s)
  s.sales = []
  s.focus = ''
  s.wave = 1
  s.phase = 'wave'
  s.lock++
  s.heat = ignition(s)
  if (!Object.keys(needs(s.heat)).length) office(s)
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
    `Round ${s.round}, wave ${s.wave} · Insured losses ${covered.join(', ') || 'none'}. Uninsured losses ${uninsured.join(', ') || 'none'}. ${v.demo ? 'Demolished ' + v.demo + '. ' : ''}Claims £${v.claims} · Water £${2 * v.paid}.`,
  )
  s.crews = s.crews.filter((c) => c === 'I' || !s.moves.some((m) => m[0] === c))
  s.site = s.site || s.placed
  s.placed = ''
  s.moves = []
  s.tool = ''
  s.focus = ''
  s.lock++
  s.heat = v.next
  if (s.cash < 0) s.result = 'You could not pay the immediate fire costs.'
  else if (!Object.keys(needs(v.next)).length) office(s)
  else s.wave++
}
export function step(s: State, action: string) {
  check(!s.result, 'The season has ended.')
  const [verb, id = ''] = action.split(':')
  if (verb === 'plot' && id in map) {
    s.focus = s.phase === 'sales' && s.focus === id ? '' : id
    if (s.phase === 'wave' && s.tool) allocate(s, id)
    return
  }
  if (s.phase === 'sales') {
    if (verb === 'sell' && saleable(s, id)) {
      toggle(s.sales, id, Math.min(2, s.cash))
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
      s.water = s.mode === 'drought' ? 1 : 2
      s.lock++
      return
    }
  }
  throw new Error('That choice is unavailable.')
}
