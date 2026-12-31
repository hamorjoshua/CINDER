import { seasons, roundLabel, year, type State } from '../engine/index.ts'
import type { Trial } from '../engine/opening.ts'
import { btn, go, money } from './controls.ts'

export const slots = {
  season: 'Single season',
  campaign: 'Three-year campaign',
  winter: 'Recorded winter',
  cities: 'Two cities',
  confidence: 'Public confidence',
  reserve: 'Seasonal reserve',
  study: 'Drought opening',
  practice: 'Round 3 practice',
}
export type Slot = keyof typeof slots
export type Saved = { state: State; undo: State[]; trial?: Trial }
export const slotFor = (s: State): Slot =>
  s.mode === 'campaign' || s.mode === 'confidence' || s.mode === 'reserve' ? s.mode : 'season'

export function games(
  s: State,
  modes: Record<string, string>,
  reuse: boolean,
  slot: Slot,
  load: (id: Slot) => Saved | undefined,
) {
  const campaign = s.mode === 'campaign'
  const saved = (Object.keys(slots) as Slot[]).flatMap((id) => {
    if (id === slot) return []
    const entry = load(id)
    if (!entry) return []
    const game = entry.state
    const place = game.phase === 'winter' ? 'Winter ' + year(game.round) : roundLabel(game)
    const status =
      id === 'study'
        ? 'Opening exercise'
        : `${place} · ${money(game.cash)} · ${game.result ? 'Finished' : 'Deal ' + game.rng.seed}`
    return [btn('!resume:' + id, `${slots[id]}<small>${status}</small>`, 'save-slot')]
  })
  const option = (id: string) =>
    `<option value="${id}" ${s.mode === id ? 'selected' : ''}>${modes[id]}</option>`
  return `${saved.length ? '<div class="line saved-jump"><b>New game</b>' + btn('!saves', 'Other saves · ' + saved.length + ' ↓', 'link') + '</div>' : ''}
    <fieldset class="game-type" aria-label="Game length">
    <label><input type="radio" name="length" value="campaign" ${campaign ? 'checked' : ''}><span>Three years</span></label>
    <label><input type="radio" name="length" value="season" ${!campaign ? 'checked' : ''}><span>One season</span></label>
    </fieldset>
    <div class="long-choice">
      <div class="case-banner"><span class="tile warehouse"></span><span class="tile square"></span><span class="tile cistern"></span></div>
      <h3>Three-year campaign</h3>
      <p>Eight incidents a year. Carry your cash, city and equipment through two winters of reconstruction.</p>
      <p>Crosswinds · Original · High Summer</p>
      <div class="cases-list">${btn('!sample', 'Try the first winter · Deal 16', 'link')}${btn('!cities', 'Compare two cities · Deal 0', 'link')}</div>
    </div>
    <div class="short-choice">
      <fieldset class="season-options"><legend>Fire season</legend>
        ${Object.entries(seasons)
          .map(
            ([id, title]) =>
              `<label><input type="radio" name="season" value="${id}" ${id === s.season ? 'checked' : ''}>
          <span><strong>${title}</strong><small>${id === 'original' ? 'The cooperage crossing' : 'Converging fires'}</small></span></label>`,
          )
          .join('')}
      </fieldset>
      <label>Rules<select id="mode">
        ${['standard', 'charter', 'drought'].map(option).join('')}
        <optgroup label="Experiments">${option('confidence')}${option('reserve')}</optgroup>
      </select></label>
      <p class="rule-blurb" data-rule="confidence">Public confidence starts at 70. Below 50, demand falls to one new policy per round.</p>
      <p class="rule-blurb" data-rule="reserve">Spend up to eight emergency units across the entire season. Each costs £2. There are no refills.</p>
      <p class="rule-blurb" data-rule="drought">One emergency unit per incident. Unused water expires after the incident.</p>
    </div>
    <label>Deal number<input id="seed" inputmode="numeric" value="${reuse ? s.rng.seed : ''}" placeholder="Random" maxlength="10"></label>
    ${btn('!reuse', 'Use current deal · ' + s.rng.seed, 'link')}
    <p class="slot-note">Starting replaces only the <b id="replace-slot"></b> save.</p>
    <div class="actions">${btn('!close', 'Cancel')}${go('!start', 'Start game')}</div>
    ${saved.length ? '<h3 id="other-saves">Other saves</h3><div class="group saves">' + saved.join('') + '</div>' : ''}
    <div class="case-link">${btn('!study', 'Try the Drought opening', 'link')}${btn('!cases', 'Play a decision from a recorded deal', 'link')}</div>`
}

export function citiesIntro() {
  return `<div class="case-banner"><span class="tile warehouse"></span><span class="tile square"></span><span class="tile cistern"></span></div>
    <h3>One winter, two futures</h3>
    <p>Deal 0 ends its first year with £11 and ten vacant lots. One company builds warehouses. The other installs a cistern and opens a public square.</p>
    <p>Both pass all three inspections. Switch between their maps at any round, or revise a winter and play forward.</p>
    <p class="note">Opening the comparison replaces only the Two cities save.</p>
    <div class="actions">${btn('!close', 'Cancel')}${go('!example:public', 'Compare cities')}</div>`
}

export function sample() {
  return `<div class="case-banner"><span class="tile vacant"></span><span class="tile brick"></span><span class="tile timber"></span></div>
  <h3>Winter after Crosswinds</h3>
  <p>Take over after eight recorded incidents in deal 16. The company has £10, a reserve engine and twelve vacant lots. Reopen the western streets or leave a gap in the path of next year’s fires.</p>
  <p class="note">You can finish years two and three. Starting replaces only the Recorded winter save.</p>
  <div class="actions">${btn('!close', 'Cancel')}${go('!sample-start', 'Plan the city')}</div>`
}
