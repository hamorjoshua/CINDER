import {
  consequence,
  observation,
  opening,
  noSaleRoutes,
  noSaleMap,
  type NoSaleRoute,
  type Trial,
} from '../engine/opening.ts'
import { board, gear } from './art.ts'
import { card, type Incident, type State } from '../engine/index.ts'
import { btn, go, head, money, row } from './controls.ts'

export const studyIntro =
  () => `<p>Play the opening of Crosswinds under Drought. Your company has one emergency water unit for this incident. Aim to keep the company solvent and pass all eight rounds.</p>
<p>First choose your own sales and response. Then try a specified hand. Predict what will happen before comparing the routes.</p>
<p class="note">This exercise replaces only the previous opening exercise. Your choices and predictions stay on this device. At the end you can download a copy.</p>
<div class="actions">${btn('!close', 'Cancel')}${go('!study-start', 'Try the opening')}</div>`

function attempt(label: string, entry: Incident) {
  const { pattern, match, lost } = observation(entry)
  return (
    `<h3>${label}</h3>` +
    row('Policies written', entry.sales.join(' · ') || 'None') +
    row('Lost', lost.join(' · ') || 'None') +
    row(
      'Opening',
      match
        ? 'Same orders as planner'
        : pattern
          ? 'Same firebreaks at C2 and C3'
          : 'Different route',
    )
  )
}

function faces(cards: string[], sales?: string[]) {
  return cards
    .map((c) => {
      const label = card[c] || (sales?.includes(c) ? 'New policy ' : 'Policy ') + c
      const type = card[c]
        ? sales && c === 'W'
          ? 'cart'
          : 'crew'
        : sales?.includes(c)
          ? 'written'
          : 'policy'
      const face = card[c] ? gear(c) : c
      return `<span role="img" class="draw-card ${type}" title="${label}" aria-label="${label}">${face}</span>`
    })
    .join('')
}

function hand(entry: Incident) {
  return `<div class="draw-order"><b>Round ${entry.round}</b>${faces(entry.draw, entry.sales)}</div>`
}

function pileExample() {
  const pile = opening(true).pile
  return `<div class="pile-example">
    <b>Draw pile before removing losses</b>
    <div>${faces(pile)}</div>
    <p>${pile.map((c) => card[c] || c).join(' · ')}</p>
  </div>`
}

function branch(name: 'B1' | 'C2') {
  const s = consequence(name)
  return `<div class="opening-route"><h3>Save ${name}</h3>
    <p>Survey ${name === 'B1' ? 'C3' : 'B2'} · Close at ${money(s.history[0]!.cash)}</p>
    ${s.history.slice(1).map(hand).join('')}
    ${row('Round 3 sparks', Object.keys(s.heat).join(' '))}
  </div>`
}

// A read-only reconstruction. Switching panels does not change the player's
// submitted trial, open a practice save or reveal the next shuffled hand.
export function compareMaps(route: NoSaleRoute, round: 1 | 3) {
  const s = noSaleMap(route, round)
  const hand = s.history.at(-1)!
  const lost = hand.waves.flatMap((w) => [...w.burned, w.demo]).filter(Boolean)
  const options = Object.entries(noSaleRoutes).map(([id, name]) =>
    btn('!maps:' + id + ':' + round, name, '', false, `aria-pressed="${id === route}"`),
  )
  const turns = [1, 3].map((n) =>
    btn('!maps:' + route + ':' + n, 'After round ' + n, '', false, `aria-pressed="${n === round}"`),
  )
  const first = {
    save_both:
      'The engine saves B1. The brigade and emergency water save C2. Every building survives.',
    leave_C2: 'The engine saves B1. Let C2 burn, then send the brigade and emergency water to C3.',
    leave_B1:
      'The engine saves C2. Let B1 burn, then send the brigade to B2 and emergency water to A1.',
  }[route]
  const third =
    route === 'leave_C2'
      ? 'The C2 spark goes out. The crew can demolish A4 to stop the western fire. Water saves B2.'
      : 'C2 ignites again. The planner demolishes it to protect C3 and waters B2. The fire from A4 spreads east.'
  return `<div class="map-study">
    <div class="map-switch" role="group" aria-label="Opening response">${options.join('')}</div>
    <div class="map-switch" role="group" aria-label="Compare incidents">${turns.join('')}</div>
    <div class="map-stats"><strong>${25 - s.dead.length} standing</strong><span>${s.insured.length} policies · ${money(s.cash)}</span></div>
    ${board(s, true)}
    <p class="map-caption">${round === 1 ? first : third}</p>
    ${row('Lost this round', lost.join(' · ') || 'None')}
    <p>No opening sales. All three companies have the same cash, insurance and draw through round 3. The first loss changes where the crew can use demolition.</p>
    <p class="note">The numbers on the barriers show when buildings fell. × marks demolition. “Out” marks a blocked spark.</p>
    <div class="actions">${go('!close', 'Back to the openings')}</div>
    </div>`
}

export function studyPanel(s: State, trial: Trial) {
  if (!trial.first)
    return (
      head(
        'Opening 1 of 2',
        'Your first response',
        'Your choices are recorded. Try one more opening with D2 already sold. You can keep or change your approach.',
      ) +
      row('Balance', money(s.cash)) +
      row('Buildings standing', 25 - s.dead.length) +
      `<div class="actions">${go('!study-fixed', 'Try the specified hand')}</div>`
    )
  if (!trial.prediction)
    return (
      head(
        'Both responses recorded',
        'Predict round 3',
        'Assume the brigade and emergency water saved B1. C2 and C3 burned. The surveyor reduced the C3 claim.',
      ) +
      `<fieldset class="predict"><legend>What happens to the scheduled C2 spark?</legend>
      <label><input type="radio" name="spark" value="same">It ignites C2 again</label>
      <label><input type="radio" name="spark" value="blocked">It goes out on the vacant lot</label>
      <label><input type="radio" name="spark" value="moves">It moves to a neighbor</label></fieldset>
      ${pileExample()}
      <p>Write D1 and E4 in round 2, then E5 and D4 in round 3. Assume no further losses or purchases.</p>
      <fieldset class="predict"><legend>When do you draw the water cart?</legend>
      <label><input type="radio" name="cart" value="2">Round 2</label>
      <label><input type="radio" name="cart" value="3">Round 3</label>
      <label><input type="radio" name="cart" value="later">Later</label></fieldset>
      <div class="actions">${go('!study-answer', 'Compare the openings')}</div>`
    )
  const { spark, cart } = trial.prediction
  const points = Number(spark === 'blocked') + Number(cart === '3')
  return (
    head(
      'Drought · Crosswinds',
      'Two futures for C3',
      'The planner saves B1 and surveys C3. It accepts a £1 claim to keep B2 and leave a firebreak at C2.',
    ) +
    row('Correct predictions', points + ' / 2') +
    row('C2 spark', (spark === 'blocked' ? 'Correct · ' : 'Missed · ') + 'Blocked') +
    row('Water cart', (cart === '3' ? 'Correct · ' : 'Missed · ') + 'Round 3') +
    `<p class="note">C2’s ruins stop its next spark. C3’s policy leaves the pile. B2 still ends the second draw, leaving Water cart and Demolition for round 3. Save C2 instead and B2 falls. The cart comes out one round earlier. B2 blocks its spark and C2 can ignite again.</p>
    <p>Both routes start with D2 sold. Both sell D1 and E4 next, then E5 and D4. Neither has shuffled yet.</p>
    <div class="opening-hands">${branch('B1')}${branch('C2')}</div>
    <p>Gold cards are new sales. The blue frame marks the water cart. The third policy ends each draw. These hands are the same on every deal with these orders.</p>
    <div class="attempts"><section>${attempt('Your opening', trial.first)}</section><section>${attempt('With D2 sold', s.history[0]!)}</section></div>
    ${btn('!study-download', 'Download my choices and predictions', 'link')}
    <div class="opening-route">
      <h3>Play on · Deal 2</h3>
      <p>Both routes can win. After saving B1, try writing E5 and D4. After saving C2, try skipping sales. Leave E5 uninsured, demolish A4 and save C3 on the next wave. Check how many buildings you can still reach.</p>
      <p>Starting replaces only the Round 3 practice save.</p>
      <div class="actions">${btn('!practice:B1', 'B1 saved')}${btn('!practice:C2', 'C2 saved')}</div>
    </div>
    <div class="opening-route">
      <h3>What if you make no sales?</h3>
      <p>The longer draw gives you an engine. Saving both buildings now can put five more at risk in round 3. See what changes when all three decisions cost the same.</p>
      ${btn('!maps:save_both:1', 'Compare the three maps', 'link')}
    </div>
    <div class="actions">${btn('!study', 'Retry')}${go('!new', 'Games & saves')}</div>`
  )
}
