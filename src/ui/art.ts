import {
  kind,
  map,
  plots,
  forecast,
  projection,
  saleable,
  needs,
  winds,
  type State,
} from '../engine/index.ts'
import { btn } from './session.ts'
const fire = `<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M7 26Q-2 22 5 9L7 15Q13 9 11 1C23 11 27 23 15 28Q9 29 7 26Z" fill="#dc3b10" stroke="#fff5cd" stroke-width="1.8"/><path fill="#ffdf65" d="M11 26q-6-2 2-13q7 10-2 13Z"/></svg>`
const shield = `<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M1 3L12 1 23 3V14Q23 22 12 27Q1 22 1 14Z" fill="currentColor" stroke="#fff8d7" stroke-width="1.7"/><path d="M6 13l4 4 8-9" stroke="#ffffe7" stroke-width="2.8" fill="none"/></svg>`
const water = `<svg viewBox="0 0 24 29" aria-hidden="true"><path d="M12 2Q1 14 2 19C3 31 21 31 22 19Q23 14 12 2Z" stroke="#fff" stroke-width="1.8" fill="#1173a2"/><path d="M6 17Q5 22 11 24" stroke="#9eeefa" stroke-width="2" fill="none"/></svg>`
const deck: Record<string, number> = { S: 0, K: 0, B: 1, H: 1, E: 2, R: 2, W: 3, X: 4, I: 5, $: 6 }
export const gear = (key: string) =>
  `<span class="token" aria-hidden="true" style="--x:${(((deck[key] ?? 0) % 4) * 100) / 3}%;--y:${(Math.floor((deck[key] ?? 0) / 4) * 100) / 3}%"></span>`
export function board(s: State) {
  const [wind, , spark] = forecast(s),
    proj = projection(s),
    next = needs(proj.next)
  const ground = plots
    .map((p, idx) => {
      const owned = s.insured.includes(p),
        dead = s.dead.includes(p),
        pending = s.sales.includes(p)
      const ignition = !dead && s.phase === 'sales' && spark.split(' ').includes(p)
      const need = s.phase === 'wave' ? proj.need[p] : 0,
        lost = need && proj.lost.includes(p),
        safe = need && !lost
      const alerted = ignition || lost
      const k = map[p]!
      const cls = [
        'plot',
        pending ? 'signed' : '',
        dead ? 'empty' : '',
        s.focus === p ? 'marked' : '',
        alerted ? 'burning' : safe ? 'wet' : next[p] ? 'warn' : '',
      ].join(' ')
      const count = need ? (proj.demo === p ? '×' : (proj.drops[p] || 0) + '/' + need) : ''
      const hot =
        alerted || safe
          ? `<span class="alarm">${safe ? water : fire}${count}</span>`
          : next[p]
            ? `<span class="coming">Next · ${next[p]}</span>`
            : ''
      const eligible = s.phase === 'sales' && saleable(s, p)
      const flag =
        owned || pending
          ? `<span class="insured">${shield}</span>`
          : eligible
            ? '<i class="eligible"></i>'
            : ''
      const text = `${p} ${dead ? 'empty lot' : kind[k]}${owned ? ', insured' : ''}${pending ? ', selected' : ''}${ignition ? ', ignition' : ''}${need ? ', water ' + count : ''}${next[p] ? ', next threat ' + next[p] : ''}`
      return btn(
        'plot:' + p,
        `<span class="addr">${p}</span>${flag}${hot}${p === (s.placed || s.site) ? '<i class="cistern">I</i>' : ''}`,
        cls,
        false,
        `aria-label="${text}" style="--cx:${(idx % 5) * 25}%;--cy:${Math.floor(idx / 5) * 25}%"`,
      )
    })
    .join('')
  return `<div class="atlas"><div class="weather"><span><b>${winds[wind]}</b> Wind to the ${wind.toLowerCase()}</span>${btn('?forecast', 'Forecast', 'link')}</div><div class="town">${ground}<span class="avenue"></span></div><div class="key"><span>${shield}Insured</span><span>${fire}${s.phase === 'sales' ? 'Ignition' : 'Threat'}</span><span>${s.phase === 'sales' ? '<i class="eligible"></i> Eligible' : s.phase === 'wave' ? water + 'Water / need' : 'Ash · Lost'}</span></div></div>`
}
