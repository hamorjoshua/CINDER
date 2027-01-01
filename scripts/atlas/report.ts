import {
  card,
  contractNames,
  forecast,
  kindAt,
  price,
  rate,
  roundLabel,
  year,
  type State,
  type WaveRecord,
} from '../../src/engine/index.ts'
import { board } from '../../src/ui/art.ts'
import { worksList } from '../../src/ui/campaign.ts'
import { money, row } from '../../src/ui/controls.ts'
import { vignette } from '../../src/ui/illustrations.ts'
import { incidentNotes } from '../../src/ui/record.ts'

const sites = (selected: string[]) => selected.join(' · ') || 'None'

function dispatch(w: WaveRecord) {
  const orders = w.moves.map(([key, ...targets]) => {
    if (key === 'I') return row('Portable cistern', targets.join(' → '))
    return row(key === '$' ? 'Emergency water · £2' : card[key!]!, sites(targets))
  })
  return (
    '<h3>Wave ' +
    w.wave +
    '</h3>' +
    (orders.join('') || '<p>No crew orders</p>') +
    (w.saved.length ? row('Saved', sites(w.saved)) : '') +
    (w.burned.length ? row('Burned', sites(w.burned)) : '') +
    (w.demo ? row('Demolished', w.demo) : '') +
    (w.claims ? row('Claims', money(-w.claims)) : '')
  )
}

export function report(s: State): [string, string] {
  const company = contractNames[s.contract]
  if (s.phase === 'winter') {
    const plan = s.winters[year(s.round) - 1]!
    return [
      'Winter ' + year(s.round),
      '<div class="plate-title">' +
        vignette('winter') +
        '<h3>' +
        company +
        '</h3></div>' +
        row('Before signing', money(s.cash)) +
        row('Expired', sites(plan.expired)) +
        worksList(plan) +
        row('After signing', money(s.cash - plan.cost)) +
        '<p class="note">Every new building includes a policy. A square or cistern stays a public firebreak.</p>',
    ]
  }
  const r = s.history[s.round - 1]!
  const draws = r.draw.map((c) => card[c] || c + ' ' + money(rate[kindAt(c, s.works)]!))
  const note = incidentNotes(s, r)
  return [
    'Fire report · ' + roundLabel(s),
    '<h3>' +
      company +
      '</h3><div class="recorded-fire">' +
      board(s) +
      '</div>' +
      row('Sparks', sites(forecast(s)[2].split(' '))) +
      (r.sales.length ? row('Policies sold', sites(r.sales)) : '') +
      '<p><b>Draw</b> · ' +
      draws.join(', ') +
      '</p>' +
      note +
      (r.waves.map(dispatch).join('') || '<p>No dispatch required.</p>') +
      (r.equipment ? row(card[r.equipment]!, money(-price[r.equipment]!)) : '') +
      row('Closing balance', money(r.cash)),
  ]
}
