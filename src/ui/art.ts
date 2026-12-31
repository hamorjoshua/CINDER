import {
  kind,
  map,
  plots,
  forecast,
  outlook,
  saleable,
  winds,
  type Route,
  type State,
} from '../engine/index.ts'
import { aftermath, changes, lossAt } from '../engine/history.ts'
import { btn } from './session.ts'

const fire = `<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M7 26Q-2 22 5 9L7 15Q13 9 11 1C23 11 27 23 15 28Q9 29 7 26Z" fill="#dc3b10" stroke="#fff5cd" stroke-width="1.8"/><path fill="#ffdf65" d="M11 26q-6-2 2-13q7 10-2 13Z"/></svg>`
const shield = `<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M1 3L12 1 23 3V14Q23 22 12 27Q1 22 1 14Z" fill="currentColor" stroke="#fff8d7" stroke-width="1.7"/><path d="M6 13l4 4 8-9" stroke="#ffffe7" stroke-width="2.8" fill="none"/></svg>`
const water = `<svg viewBox="0 0 24 29" aria-hidden="true"><path d="M12 2Q1 14 2 19C3 31 21 31 22 19Q23 14 12 2Z" stroke="#fff" stroke-width="1.8" fill="#1173a2"/><path d="M6 17Q5 22 11 24" stroke="#9eeefa" stroke-width="2" fill="none"/></svg>`
const barrier = `<svg class="barrier" viewBox="0 0 24 22" aria-hidden="true"><path d="M5 4v17M19 4v17" stroke="currentColor" stroke-width="3"/><path fill="currentColor" d="M1 5h22v10H1z"/><path d="m2 14 5-8m2 8 5-8m2 8 5-8" stroke="#192d39" stroke-width="3"/></svg>`
const deck: Record<string, number> = { S: 0, K: 0, B: 1, H: 1, E: 2, R: 2, W: 3, X: 4, I: 5, $: 6 }
export const gear = (key: string) =>
  `<span class="token" aria-hidden="true" style="--x:${(((deck[key] ?? 0) % 4) * 100) / 3}%;--y:${(Math.floor((deck[key] ?? 0) / 4) * 100) / 3}%"></span>`

// A short arrow straddles the shared edge, leaving the roof and address clear.
function arrows(paths: Route[], stops: Route[]) {
  if (!paths.length && !stops.length) return ''
  // On a historical map a side fire can send heat back onto its own
  // source in a later wave. Keep the outward arrow visible on that edge.
  const visible = stops.filter((s) => !paths.some((r) => r.from === s.to && r.to === s.from))
  const marks = [...paths, ...visible].map(({ from, to }, i) => {
    const a = plots.indexOf(from),
      b = plots.indexOf(to)
    const x = 50 * (1 + (a % 5) + (b % 5))
    const y = 50 * (1 + Math.floor(a / 5) + Math.floor(b / 5))
    const angle = b - a === 1 ? 0 : b - a === -1 ? 180 : b > a ? 90 : -90
    const stopped = i >= paths.length
    const shape = stopped ? 'M-12 -3H2V-11H8V11H2V3H-12Z' : 'M-12 -4H-2V-11L13 0 -2 11V4H-12Z'
    return `<g transform="translate(${x} ${y}) rotate(${angle})" class="${stopped ? 'stopped' : ''}"><path d="${shape}"/><path d="${shape}"/></g>`
  })
  return `<svg class="routes" viewBox="0 0 500 500" aria-hidden="true">${marks.join('')}</svg>`
}

export function board(s: State) {
  const [wind, , sparks] = forecast(s)
  const sales = !s.result && s.phase === 'sales'
  const live = !s.result && s.phase === 'wave'
  const plan = live || sales ? outlook(s) : null
  const entry = s.history.find((r) => r.round === s.round)
  const past = !plan && entry ? aftermath(s, entry) : null
  const paths = plan?.paths ?? past?.paths ?? []
  const stops = plan?.stops ?? past?.stops ?? []
  const diff = changes(s)
  const ground = plots
    .map((p, idx) => {
      const owned = s.insured.includes(p),
        dead = s.dead.includes(p),
        pending = s.sales.includes(p)
      const loss = dead && lossAt(s, p)
      const gained = diff?.gained.includes(p),
        lost = diff?.lost.includes(p)
      const address = gained ? '+ ' + p : lost ? '− ' + p : p
      const spark = sparks.split(' ').includes(p)
      const ignition = sales && !dead && spark
      const blocked =
        dead && spark && (sales || (live && entry?.dead.includes(p)) || past?.blocked.includes(p))
      const need = live ? plan!.need[p] : 0
      const demo = plan?.demo === p
      const burning = ignition || (need && plan!.burned.includes(p))
      const saved = !dead && ((need && !burning && !demo) || past?.saved.includes(p))
      const next = plan?.nextNeed[p]
      const eased = plan?.eased.includes(p)
      const eligible = sales && saleable(s, p)
      const cls = [
        'plot',
        pending ? 'signed' : '',
        dead ? 'empty' : '',
        gained ? 'gained' : lost ? 'lost' : '',
        past?.fallen.includes(p) ? 'fresh-loss' : '',
        s.focus === p && !s.result ? 'marked' : '',
        demo ? 'clearing' : burning ? 'burning' : saved ? 'wet' : next ? 'warn' : '',
      ].join(' ')
      const count = need ? (plan!.drops[p] || 0) + '/' + need : ''
      const countText = count.replace('/', ' of ')
      const details = [
        p,
        dead ? 'firebreak' : kind[map[p]!],
        gained && 'lost on previous run',
        lost && 'standing on previous run',
        loss && `${loss.demolished ? 'demolished' : 'burned'} in round ${loss.round}`,
        owned ? 'insured' : !dead && 'uninsured',
        pending ? 'selected' : eligible && 'eligible',
        ignition && 'ignition',
        blocked && 'spark blocked',
        ...paths.filter((r) => r.to === p).map((r) => r.heat + ' heat from ' + r.from),
        ...stops.filter((r) => r.to === p).map((r) => 'stops ' + r.heat + ' heat from ' + r.from),
        demo ? 'demolition' : need && `${countText} water, ${saved ? 'protected' : 'will burn'}`,
        past && saved && 'rescued',
        next && `next wave needs ${next} water`,
        eased && !next && 'next threat averted',
        live && p === (s.placed || s.site) && 'cistern',
      ]
      const flag =
        owned || pending
          ? `<span class="insured">${shield}</span>`
          : eligible
            ? '<i class="eligible"></i>'
            : ''
      let status = ''
      if (dead) {
        status = `<span class="ruin${blocked ? ' stopped' : ''}">${barrier}${blocked ? 'Out' : loss ? (loss.demolished ? '×' : '') + loss.round : ''}</span>`
      } else if (demo) status = `<span class="alarm">${barrier}Raze</span>`
      else if (burning || saved)
        status = `<span class="alarm">${saved ? water : fire}${count}</span>`
      if (next || eased)
        status += `<span class="coming${saved ? ' again' : ''}${eased && !next ? ' averted' : ''}">${next ? 'Next ' + next : 'Safe'}</span>`
      return btn(
        s.result ? '?plot:' + p : !sales && !s.tool ? '?inspect:' + p : 'plot:' + p,
        `<span class="addr">${address}</span>${flag}${status}${live && p === (s.placed || s.site) ? '<i class="cistern">I</i>' : ''}`,
        cls,
        false,
        `aria-label="${details.filter(Boolean).join(', ')}" style="--cx:${(idx % 5) * 25}%;--cy:${Math.floor(idx / 5) * 25}%"`,
      )
    })
    .join('')
  const key = [
    shield + 'Insured',
    sales ? '<i class="eligible"></i> Eligible' : water + (live ? 'Water / need' : 'Saved'),
    plan ? fire + (sales ? 'Spark' : 'Threat') : '',
    s.dead.length || !plan ? barrier + 'Firebreak' : '<i class="next-key"></i>Next',
  ]
    .filter(Boolean)
    .map((k) => `<span>${k}</span>`)
    .join('')
  const caption = plan ? `Wind to the ${wind.toLowerCase()}` : `After incident ${s.round} · ${wind}`
  return `<div class="atlas"><div class="weather"><span><b>${winds[wind]}</b> ${caption}</span>${btn('?forecast', 'Forecast', 'link')}</div><div class="town">${ground}<span class="avenue"></span>${arrows(paths, stops)}</div><div class="key">${key}</div></div>`
}
