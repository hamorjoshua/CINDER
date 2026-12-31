import { card, kind, map, seasons, type Incident, type State } from '../engine/index.ts'
import { canReplay } from '../engine/decisions.ts'
import { aftermath, changes, lossAt, losses } from '../engine/history.ts'
import { btn, go, head, money, row } from './session.ts'

function cause(s: State, entry: Incident) {
  const { paths, stops, blocked, shields } = aftermath(s, entry)
  const notes: string[] = []
  for (const plot of blocked) {
    const loss = lossAt(s, plot)
    if (loss)
      notes.push(
        `The spark at <b>${plot}</b> went out on the ${loss.demolished ? 'lot cleared' : 'ruins left'} in round ${loss.round}.`,
      )
  }
  for (const p of new Set(paths.map((r) => r.from))) {
    const rescue = s.history
      .slice()
      .reverse()
      .find((r) => r.round < entry.round && r.waves.some((w) => w.saved.includes(p)))
    if (rescue) {
      const targets = paths.filter((r) => r.from === p).map((r) => r.to)
      notes.unshift(
        `<b>${p}</b> survived round ${rescue.round}. This time it carried fire to <b>${targets.join(' and ')}</b>.`,
      )
    }
  }
  for (const { from, to, water } of shields)
    notes.push(
      `Saving uninsured <b>${from}</b> cut the next wave’s water need at insured <b>${to}</b> by ${water}.`,
    )
  if (!notes.length && stops.length) {
    const { from, to, heat } = stops[0]!
    const loss = lossAt(s, to)
    if (loss)
      notes.push(
        `The firebreak at <b>${to}</b> from round ${loss.round} stopped ${heat} heat from <b>${from}</b>.`,
      )
  }
  return notes.length ? `<p class="note">${notes.join(' ')}</p>` : ''
}

function timeline(s: State, entry: Incident) {
  const bars = s.history.map((r) => {
    const standing = 25 - r.dead.length - r.waves.flatMap(losses).length
    return btn(
      '!round:' + r.round,
      `<span class="bar-chart"><i style="height:${standing * 4}%"></i></span>${r.round}`,
      '',
      false,
      `aria-pressed="${r.round === entry.round}" aria-label="Round ${r.round}, ${standing} standing"`,
    )
  })
  return `<div class="timeline" role="group" aria-label="Buildings standing after each incident">${bars.join('')}</div>`
}

function comparison(view: State) {
  const diff = changes(view)
  if (!diff) return ''
  const { prior, gained, lost } = diff
  return `<div class="comparison">
    <small>Previous run · Round ${prior.round}</small>
    <p>${money(prior.cash)} · ${prior.policies} policies · ${25 - prior.dead.length} standing</p>
    ${gained.length ? `<p class="good"><b>+ Now standing</b> · ${gained.join(' · ')}</p>` : ''}
    ${lost.length ? `<p class="bad"><b>− Now lost</b> · ${lost.join(' · ')}</p>` : ''}
    ${!lost.length && !gained.length ? '<p>The same buildings survived.</p>' : ''}
  </div>`
}

export function ending(final: State, view: State) {
  const entry = final.history.find((r) => r.round === view.round)
  const tally = final.history.flatMap((r) =>
    r.waves.flatMap(losses).filter((p) => r.insured.includes(p)),
  ).length
  const complete = canReplay(final)
  const description = final.won
    ? `Closed with ${money(final.cash)}, ${final.insured.length} policies and ${25 - final.dead.length} standing.`
    : final.result
  const heading = head(
    `${seasons[final.season]} · ${final.mode === 'charter' ? 'City charter' : final.mode} · Deal ${final.rng.seed}`,
    final.won ? 'Victory' : 'Season over',
    description,
  )
  const actions = `<div class="actions">${btn('!log', 'Ledger')}${go('!new', 'New game')}</div>`
  if (!entry) return heading + actions
  const { saved, fallen } = aftermath(final, entry)
  const survivors = saved.filter((p) => !fallen.includes(p))
  const again = saved.filter((p) => fallen.includes(p))
  const demo = entry.waves.find((w) => w.demo)?.demo
  const burned = fallen.filter((p) => p !== demo)
  const claims = entry.waves.reduce((total, w) => total + w.claims, 0)
  const water = entry.waves.reduce((total, w) => total + 2 * w.paid, 0)
  return (
    heading +
    `<div class="history">
      <div class="line"><h3>City history</h3><small>Standing by round</small></div>
      ${timeline(final, entry)}
      <p>Choose a round to revisit the map. Tap a plot to trace its story.</p>
      <div class="line"><h3>Incident ${entry.round}</h3><b>${25 - view.dead.length} standing</b></div>
      ${comparison(view)}
      ${entry.partial ? '<p>Recording resumed during this fire. Older moves are in the ledger.</p>' : ''}
      ${cause(final, entry)}
      ${entry.sales.length ? row('Policies written', entry.sales.join(' · ')) : ''}
      ${row('Rescued', survivors.join(' · ') || 'None')}
      ${again.length ? row('Saved, then lost', again.join(' · ')) : ''}
      ${row('Burned', burned.join(' · ') || 'None')}
      ${demo ? row('Demolished', demo) : ''}
      ${row('Claims · Water', '£' + claims + ' · £' + water)}
      ${entry.equipment ? row('Bought', card[entry.equipment]!) : ''}
      ${complete ? row('Season losses', `${tally} insured · ${final.dead.length - tally} uninsured`) : ''}
      ${complete ? btn('!replay', 'Replay from round ' + entry.round, 'replay') : ''}
    </div>` +
    actions
  )
}

export function plotHistory(s: State, p: string): [string, string] {
  const lines = []
  for (const entry of s.history) {
    const { paths, stops, blocked, shields } = aftermath(s, entry)
    const label = 'Round ' + entry.round
    if (entry.sales.includes(p)) lines.push(row(label, 'Policy written'))
    if (blocked.includes(p)) lines.push(row(label, 'Spark stopped by firebreak'))
    for (const wave of entry.waves) {
      const saved = wave.saved.includes(p)
      if (!saved && !losses(wave).includes(p)) continue
      const moves = wave.moves
        .filter((m) => (m[0] === 'I' ? m.at(-1) === p : m.slice(1).includes(p)))
        .map(([c]) => card[c!])
      const event = saved ? 'Saved' : wave.demo === p ? 'Demolished' : 'Burned'
      lines.push(
        row(
          `${label} · Wave ${wave.wave}`,
          event + (entry.insured.includes(p) ? ' · Insured' : ' · Uninsured'),
        ),
      )
      if (moves.length) lines.push(`<p>${moves.join(' + ')}</p>`)
    }
    for (const r of paths) {
      if (r.from === p) lines.push(`<p>Carried ${r.heat} heat to ${r.to}.</p>`)
      if (r.to === p) lines.push(`<p>Received ${r.heat} heat from ${r.from}.</p>`)
    }
    for (const r of stops) {
      if (r.to === p) lines.push(row(label, `Firebreak stopped ${r.heat} heat from ${r.from}`))
    }
    for (const r of shields) {
      if (r.from === p) lines.push(`<p>Reduced water needed at ${r.to} by ${r.water}.</p>`)
      if (r.to === p)
        lines.push(row(label, `Saving ${r.from} reduced water needed here by ${r.water}`))
    }
  }
  const status = s.dead.includes(p)
    ? 'Firebreak'
    : s.insured.includes(p)
      ? 'Standing · Insured'
      : 'Standing · Uninsured'
  return [
    `${p} · ${kind[map[p]!]}`,
    `<small>Final city · ${status}</small>` +
      (lines.join('') || '<p class="note">No changes recorded for this plot.</p>'),
  ]
}
