import {
  confidenceReport,
  confidenceRules,
  waterAllowance,
  saleLimit,
  type State,
} from '../engine/index.ts'
import { btn, money, row } from './controls.ts'

const detail = '<span class="info-mark" aria-hidden="true">i</span>'

export function reserveMeter(s: State, paid = 0) {
  const total = waterAllowance('reserve')
  const left = s.water - paid
  const drops = Array.from(
    { length: total },
    (_, i) => `<i class="${i < left ? 'full' : i < s.water ? 'pending' : ''}"></i>`,
  ).join('')
  return btn(
    '?measure',
    `<span>Season reserve · ${left}/${total} ${detail}</span><span aria-hidden="true">${drops}</span>`,
    'reserve-meter',
    false,
    'title="Show emergency water by round"',
  )
}

export function confidenceMeter(s: State) {
  const low = saleLimit(s) === 1
  const demand = low ? 'One sale per round until 50' : 'Below 50, one sale per round'
  return btn(
    '?measure',
    `<span>Confidence ${s.confidence} ${detail}</span><span>${demand}</span>`,
    'confidence-meter' + (low ? ' low' : ''),
    false,
    'title="Show public confidence by round"',
  )
}

export function closingMeasure(s: State) {
  if (s.mode === 'reserve') {
    const spent = waterAllowance('reserve') - s.water
    return btn(
      '?measure',
      `Water · ${spent} of ${waterAllowance('reserve')} used · ${money(2 * spent)} ${detail}`,
      'closing-measure',
    )
  }
  if (s.confidence !== null) {
    const low = s.confidence < confidenceRules.threshold
    return btn(
      '?measure',
      `Confidence · ${s.confidence}/100 · ${low ? 'Low demand' : 'Full demand'} ${detail}`,
      'closing-measure' + (low ? ' low' : ''),
    )
  }
  return ''
}

export function experimentLedger(s: State): [string, string] {
  const entries = s.history.filter((r) => r.round <= s.round)
  if (s.mode === 'reserve') {
    const total = waterAllowance('reserve')
    const rows = entries.map((r) => {
      const used = r.waves.reduce((sum, w) => sum + w.paid, 0)
      return row(
        'Round ' + r.round + ' · ' + money(used * 2),
        used + ' used · ' + r.reserve + ' left',
      )
    })
    const held = s.moves.filter((m) => m[0] === '$').length
    return [
      'Emergency water',
      '<p>Eight units cover the whole season. Each costs £2. Spend as many as you can afford in one incident or save them for later.</p>' +
        row('Committed', money((total - s.water) * 2)) +
        row('Left in reserve', s.water) +
        (held ? row('Pending this wave', held + ' · ' + money(2 * held)) : '') +
        '<h3>By incident</h3>' +
        (rows.join('') || '<p>No water used yet.</p>'),
    ]
  }
  let before = confidenceRules.initial
  const rows = entries.map((r) => {
    if (r.unpaid) return row('Round ' + r.round, 'Closed before review')
    if (s.phase === 'wave' && r.round === s.round)
      return row('Round ' + r.round, 'Review at the office')
    const { lost, saved, after } = confidenceReport(r, before)
    const note = before < confidenceRules.threshold ? ' · One sale' : ''
    const label = row('Round ' + r.round + note, before + ' → ' + after)
    before = after
    return (
      label +
      `<p class="score-notes">Rescued · ${saved.join(', ') || 'None'}<br>Lost · ${lost.join(', ') || 'None'}</p>`
    )
  })
  return [
    'Public confidence',
    `<p>Only uninsured addresses count. Each rescue earns ${confidenceRules.rescue} if the property survives the incident. Each loss costs ${confidenceRules.loss}, including demolition. Count each building once per fire.</p>
    <p>Below ${confidenceRules.threshold}, only one new customer will buy a policy per round. Reach ${confidenceRules.threshold} to restore demand.</p>` +
      row('Starting confidence', confidenceRules.initial) +
      rows.join(''),
  ]
}
