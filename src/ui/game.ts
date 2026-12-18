import { mount, head, btn, go, row, money, stat } from './session.ts'
import { board, gear } from './art.ts'
import './art.css'
import {
  initial,
  step,
  card,
  price,
  effect,
  forecast,
  schedule,
  inspection,
  map,
  kind,
  rate,
  claim,
  resistance,
  projection,
  saleable,
  needs,
  winds,
  type State,
} from '../engine/index.ts'

const rules = `<h3>Keep the company solvent</h3><p>Hold 6, 8, 10 and 12 live policies after incidents 2, 4, 6 and 8. The optional city charter also needs 16 buildings standing at the end.</p>
<h3>Write policies</h3><p>Tap a plot to see its price and risk. Write up to two policies for £1 each, beside buildings already insured at the start of the round. Draw through the third policy, including new sales. Collect their premiums. More sales mean fewer chances to draw crews.</p>
<h3>Fight the fire</h3><p>Each spark brings two heat. Add hits, then subtract one at brick buildings and terraces. Tap a response then a threatened plot. Give it at least its displayed need or it burns. Unused crews carry through the incident. The cistern can act every wave. Emergency water costs £2 per unit, with two per incident or one in drought.</p>
<h3>Watch the wind</h3><p>Commit the whole wave at once. A burn sends two heat downwind and one to each side. Grand Avenue between C and D blocks fire except at C3–D3. Empty lots and demolished buildings stop spread. Clear assignments before committing if the preview looks bad.</p>
<h3>Pay immediately</h3><p>Lost insured buildings cost their claims even if demolished. Pay before renewals. At the office receive £1 per three policies and pay £6 overhead. Buy one new response to put it on top of the deck.</p>`

function property(s: State, p: string) {
  if (!p) return ''
  if (s.dead.includes(p)) return `<p class="note">${p} · Empty lot. Blocks incoming fire.</p>`
  const type = map[p]!,
    insured = s.insured.includes(p)
  const location = s.hand.includes(p)
    ? 'in hand'
    : s.pile.includes(p)
      ? 'in draw pile'
      : 'in discard'
  const status = insured ? 'Insured · ' + location : saleable(s, p) ? 'Eligible' : 'Out of reach'
  return `<div class="property"><h3>${p} · ${kind[type]}${p === 'C3' ? ' · Cooperage' : ''}</h3><p>${status} · Resistance ${resistance(p)}</p><div class="line"><b>£${rate[type]} premium · £${claim[type]} claim</b>${s.phase === 'sales' && saleable(s, p) ? btn('sell:' + p, s.sales.includes(p) ? 'Remove' : 'Insure £1', '', !s.sales.includes(p) && s.sales.length >= Math.min(s.cash, 2)) : ''}</div></div>`
}
function panel(s: State) {
  const [, cap, sparks] = forecast(s)
  if (s.phase === 'sales') {
    const listed = s.sales.length ? s.sales.join(' · ') : 'None selected'
    return (
      head(
        `Incident ${s.round} · Up to ${cap} waves`,
        'Write policies',
        'Tap a dotted property to inspect it. Each £1 policy counts toward the three-policy limit.',
      ) +
      (s.focus ? property(s, s.focus) : row('Sparks', sparks.split(' ').join(' · '))) +
      row(`New policies · ${s.sales.length}/2`, listed) +
      `<div class="actions">${btn('?inspect', 'Inspections')}${go('reveal', 'Draw response')}</div>`
    )
  }
  if (s.phase === 'office') {
    return (
      head('Office · Round ' + s.round, 'Invest in equipment', s.summary) +
      `<div class="group">${s.shop.map((c) => btn('buy:' + c, gear(c) + '<span>' + card[c] + ' · £' + price[c] + '<small>' + effect[c] + '</small></span>', s.buy === c ? 'kit selected' : 'kit', s.cash < price[c]!)).join('')}</div>
    <p>Buy one card or keep your cash. A purchase arrives in the next hand.</p><div class="actions">${go('next', `Next incident · £${s.cash - (price[s.buy] || 0)}`)}</div>`
    )
  }
  const proj = projection(s),
    remaining = s.water - proj.paid
  const controls = [...s.crews, '$']
    .map((c) => {
      const targets = s.moves.filter((m) => m[0] === c).flatMap((m) => m.slice(1))
      const done =
        c === '$'
          ? remaining === 0 || s.cash < 2 * (proj.paid + 1)
          : targets.length >= (c === 'W' ? 2 : 1)
      return btn(
        'tool:' + c,
        gear(c) +
          '<span>' +
          card[c] +
          `<small>${targets.length ? targets.join(' · ') : c === '$' ? '£2 each · ' + remaining + ' left' : c === 'I' && (s.placed || s.site) ? 'At ' + (s.placed || s.site) : 'Available'}</small></span>`,
        s.tool === c ? 'kit selected' : 'kit',
        done,
      )
    })
    .join('')
  const next = Object.entries(needs(proj.next))
    .map(([p, n]) => p + ' (' + n + ')')
    .join(' · ')
  const warning = s.mode === 'charter' && 25 - s.dead.length - proj.lost.length < 16
  return (
    head(
      `Wave ${s.wave} of ${cap} · ${remaining} emergency left`,
      'Dispatch crews',
      s.tool === 'I' && !s.site && !s.placed
        ? 'Choose a plot for the cistern.'
        : s.tool === 'I'
          ? 'Tap a threat at ' + (s.site || s.placed) + ' or on a neighboring plot.'
          : s.tool
            ? effect[s.tool] + ' Tap a target.'
            : s.moves.some((m) => m[0] === 'W' && m.length === 2)
              ? 'Tap the water cart again to supply a second threat.'
              : 'Choose a crew, then tap a threat on the map.',
    ) +
    `<div class="group two">${controls}</div>
   <div class="line">${btn('?hand', 'View draw', 'link')}${btn('clear', 'Clear assignments', 'link', !s.moves.length && !s.placed)}</div>` +
    (s.focus && !s.tool ? property(s, s.focus) : '') +
    row('Insured losses', proj.lost.filter((p) => s.insured.includes(p)).join(' · ') || 'None') +
    row('Uninsured losses', proj.lost.filter((p) => !s.insured.includes(p)).join(' · ') || 'None') +
    row('Next threats', next || 'No further spread') +
    row(`Claims £${proj.claims} · Water £${proj.paid * 2}`, money(s.cash - proj.cost) + ' left') +
    (warning ? '<p class="note bad">This would break the city charter.</p>' : '') +
    `<div class="actions">${go('commit', proj.cost > s.cash ? 'Commit unpaid losses' : 'Commit wave')}</div>`
  )
}
mount({
  name: 'Cinder',
  version: 1,
  initial,
  step,
  board,
  panel,
  rules,
  modes: {
    standard: 'Standard',
    charter: 'City charter · Save 16',
    drought: 'Drought · One emergency unit',
  },
  top: (s) =>
    stat('Round', s.round + ' / 8') +
    stat('Cash', money(s.cash)) +
    stat('Policies', s.insured.length + ' / ' + inspection(s)) +
    stat('Standing', 25 - s.dead.length),
  help(s, topic) {
    if (topic === 'hand')
      return [
        'Current draw',
        s.hand
          .map((c) => row(card[c] || c, card[c] ? effect[c]! : '£' + rate[map[c]!] + ' premium'))
          .join(''),
      ]
    if (topic === 'forecast')
      return [
        'Fire forecast',
        '<p>Winds point toward their destination. Sparks on empty lots go out.</p>' +
          schedule
            .map(([w, n, p], i) => row(`${i + 1}. ${winds[w]} ${w} · ${n} waves`, p))
            .join(''),
      ]
    return [
      'Inspections',
      [2, 4, 6, 8].map((n) => row('After round ' + n, 4 + n + ' policies')).join('') +
        `<p class="note">${s.mode === 'charter' ? 'Finish with at least 16 buildings standing.' : 'Cash may reach zero. Pay all claims before renewals.'}</p>`,
    ]
  },
})
