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
const many = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join('')
function home(x: number, y: number, width: number, h: number, color: string, brick = false) {
  const roof = brick ? '#505668' : '#b35735'
  return `<g transform="translate(${x} ${y})" stroke="#3c3431" stroke-width=".9" stroke-linejoin="round">
 <ellipse cx="${width / 2}" cy="1" rx="${width * 0.7}" ry="3" fill="#75614f" opacity=".35" stroke="none"/>
 <path d="M0 0v-${h}h${width}v${h}Z" fill="${color}"/>
 <path fill="#81543d" d="M${width} 0l5 -3v-${h}l-5 3Z"/>
 <path fill="${color}" d="M4 -${h + 4}v-9h4v9"/>
 <path fill="${roof}" d="M-2 -${h}l6 -9h${width - 2}l5 9Z"/>
 <path d="M2 -${h + 2}h${width}M3 -${h + 5}h${width - 3}" stroke="#fff1bf" stroke-width=".6" opacity=".6"/>
 <path d="M${width / 2 - 2.4} 0v-8h5v8" fill="#724535"/>
 ${many(brick ? 2 : 1, (j) => [3, width - 7].map((i) => `<path d="M${i} -${3 + 10 * j}v-5h4v5Z" fill="#ffe29a"/><path d="M${i + 2} -${3 + 10 * j}v-5" stroke-width=".65"/>`).join(''))}
 <path d="M0 0h${width + 2}M0 -${h - 2}h${width}"/>
 </g>`
}
const tree = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><path d="M0 1v-10" stroke="#50382a" stroke-width="2"/><path fill="#72835d" stroke="#393f32" d="M0 -19Q-9 -9 -5 -5Q-2 -2 4 -4Q10 -10 0 -19Z"/><path stroke="#b1ae73" stroke-width="1.1" d="M-1 -15l-3 7m5 -4l-2 5"/></g>`
const buildings: Record<string, string> = {
  C: tree(13, 48) + home(21, 51, 27, 14, '#f2d49a') + tree(50, 55),
  B: tree(48, 50) + home(14, 54, 29, 23, '#c98963', true),
  T: home(5, 53, 21, 22, '#dab379', true) + home(30, 53, 21, 22, '#eccb8e', true),
  Y: `<g stroke="#473f37"><path d="M40 41l2 -28h6l3 28" fill="#a15640"/><path d="M40 16h10m-9 5h8m-8 5h8" stroke="#f6cf96"/><path d="M6 52V34l13 -9v9l13 -9v9l13 -9v27Z" fill="#c99655"/><path d="M5 34l14 -10m0 10l13 -10m0 10l13 -10" stroke-width="2"/>${many(4, (i) => `<path d="M${9 + i * 9} 47V37h5v10Z" fill="#4c5c61"/>`)}<path d="M3 53h50"/></g>`,
}
export function board(s: State) {
  const [wind, , fire] = forecast(s)
  const v = projection(s)
  const next = needs(v.next)
  const cells = plots
    .map((p) => {
      const dead = s.dead.includes(p),
        owns = s.insured.includes(p),
        pending = s.sales.includes(p)
      const spark = s.phase === 'sales' && fire.split(' ').includes(p) && !dead
      const risk = s.phase === 'wave' && !!v.need[p],
        saved = risk && !v.lost.includes(p)
      const cls = [
        'tile',
        owns ? 'owned' : '',
        pending ? 'pending' : '',
        spark || (risk && !saved) ? 'hot' : '',
        saved ? 'safe' : '',
        dead ? 'ash' : '',
        s.focus === p ? 'marked' : '',
        s.phase === 'sales' && saleable(s, p) ? 'quote' : '',
        next[p] ? 'nextfire' : '',
      ].join(' ')
      const img = dead
        ? '<g stroke="#746c61" fill="#95887a"><path d="M7 47l13-8 5 4 8-13 7 11 14 7z"/><path d="M12 50l26-15M13 34l35 17" stroke-width="3"/></g>'
        : buildings[map[p]!]
      const seal =
        owns || pending
          ? `<path fill="${pending ? '#2b834e' : '#17495b'}" stroke="#fff1c2" stroke-width="1" d="M43 2h16v13l-8 5-8-5Z"/><path d="M47 10l3 3 5-7" fill="none" stroke="#fff4d4" stroke-width="2"/>`
          : ''
      const flame =
        spark || risk
          ? `<g transform="translate(2 34)"><path d="M9 23Q-3 18 4 7L6 13Q12 7 9 0Q25 11 16 21Z" fill="${saved ? '#227c86' : '#cc3a1e'}" stroke="white" stroke-width="1.2"/><path fill="#ffdb6a" d="M10 21q-6-2 1-10q6 7-1 10Z"/></g>`
          : ''
      return btn(
        'plot:' + p,
        `<svg viewBox="0 0 62 60" aria-hidden="true">${img}${seal}${flame}</svg><span class="address">${p}</span>${risk ? `<strong>${v.demo === p ? '×' : (v.drops[p] || 0) + '/' + v.need[p]}</strong>` : next[p] ? '<strong>Next</strong>' : ''}${p === (s.site || s.placed) ? '<span class="tank">I</span>' : ''}`,
        cls,
        false,
        `aria-label="${p} ${dead ? 'empty lot' : kind[map[p]!]}${owns ? ', insured' : ''}${spark ? ', ignition' : ''}${risk ? ', needs ' + v.need[p] + ' water' : ''}"`,
      )
    })
    .join('')
  return `<div class="fireboard"><div class="forecast"><strong>${winds[wind]} &nbsp; Wind to the ${wind.toLowerCase()}</strong>${btn('?forecast', 'Forecast', 'link')}</div><div class="blocks">${cells}<div class="road"></div></div>
 <div class="legend"><span><i></i> Insured</span><span><i></i> ${s.phase === 'sales' ? 'Ignition' : 'Threat'}</span><span>${s.phase === 'wave' ? 'Water / need' : s.phase === 'sales' ? 'White dots · Eligible' : 'Ash · Destroyed'}</span></div></div>`
}
