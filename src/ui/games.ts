import { seasons, roundLabel, year, type State } from '../engine/index.ts'
import type { Trial } from '../engine/opening.ts'
import { firstWaveResponses, firstWinter } from '../engine/decisions.ts'
import { detail, finished, vacancy, vignette } from './illustrations.ts'
import { btn, go, money, row } from './controls.ts'

export const slots = {
  season: 'Single season',
  campaign: 'Three-year campaign',
  winter: 'Recorded winter',
  cities: 'Two cities',
  routes: 'D5 replay',
  dispatch: 'Two water orders',
  confidence: 'Public confidence',
  reserve: 'Seasonal reserve',
  study: 'Drought opening',
  practice: 'Round 3 practice',
}
export type Slot = keyof typeof slots
export type Saved = { state: State; undo: State[]; trial?: Trial; returnTo?: Slot }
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
      <div class="case-banner" role="img" aria-label="Warehouse, public square and cistern"><span class="tile warehouse"></span><span class="tile square"></span><span class="tile cistern"></span></div>
      <h3>Three-year campaign</h3>
      <p>Eight incidents a year. Carry your cash, city and equipment through two winters of reconstruction.</p>
      <p>Choose a contract in winter 1, or play unrestricted. Aim for £50 in cash or 16 buildings standing at closing.</p>
      <div class="cases-list">${btn('!sample', 'Try the first winter · Deal 16', 'link')}${btn('!cities', 'Compare two cities · Deal 0', 'link')}${btn('!lots', 'Change one lot · Deals 47 & 86', 'link')}${btn('!dispatch', 'Two water orders · Deal 1078', 'link')}</div>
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
  return `<div class="case-banner">${detail(finished('B5', 'warehouse', 1))}${detail(finished('A1', 'square', 1))}${detail(finished('C2', 'cistern', 1))}</div>
    <h3>One winter, two futures</h3>
    <p>Deal 0 ends its first year with £11 and ten vacant lots. One company builds warehouses. The other installs a cistern and opens a public square.</p>
    <p>Both pass with 13 policies. The warehouses close with £71 and 15 occupied plots. Public works close with £48 and 18 occupied plots, including four public sites.</p>
    ${btn('!example:public', 'Compare cities', 'go full')}
    <h3>Two contracts, same opening</h3>
    <div class="case-prints">${vignette('dividend')}${vignette('commission')}</div>
    <p>See two more plans from the same first winter. One earns its dividend. The other delivers 20 buildings to the Commission. Switch between maps at any round or revise a winter.</p>
    ${btn('!example:commission', 'Compare contracts', 'full')}
    <p class="note">Either comparison replaces only the Two cities save.</p>`
}

export function sample() {
  return `<div class="case-banner">${detail(vacancy(firstWinter(), 'D5'))}${detail(finished('D5', 'warehouse', 1))}${detail(finished('D5', 'cistern', 1))}</div>
  <h3>Winter after Crosswinds</h3>
  <p>Take over after eight fires in deal 16 with £10, 13 policies, a reserve engine and twelve vacancies.</p>
  <p>Start with <b>D5</b>. A gap stops a northbound fire. A warehouse might earn £4 or cost a £12 claim. A £5 cistern supplies the neighbors.</p>
  <p>Compare your last two choices, then see what happened with crews. Pick a campaign contract before you sign.</p>
  <p class="note">You can finish years two and three. Starting replaces only the Recorded winter save.</p>
  <div class="actions">${btn('!close', 'Cancel')}${go('!sample-start', 'Plan the city')}</div>`
}

export function oneLotIntro() {
  const situations = (
    [
      [
        'C5',
        47,
        'brick',
        'A last brick building',
        'A new policy earns £2 per draw. Will it recover the £4 cost?',
        'c5gap',
      ],
      [
        'B3',
        86,
        'cistern',
        'A cistern for B4',
        'The £5 cistern earns nothing. Can it help you meet a building target?',
        'b3gap',
      ],
    ] as const
  )
    .map(
      ([site, seed, use, name, question, example]) =>
        `<section class="lot-case" aria-label="Deal ${seed}, ${site}">
      <div>${detail(finished(site, use, 2))}
      <div><small>Deal ${seed} · ${site}</small><h3>${name}</h3><p>${question}</p></div></div>
      <div class="actions">${btn('!take:' + site + ':dividend', 'Dividend', '', false, `aria-label="Dividend · Play ${site}, deal ${seed}"`)}${btn('!take:' + site + ':commission', 'Commission', '', false, `aria-label="Commission · Play ${site}, deal ${seed}"`)}</div>
      ${btn('!example:' + example, 'Compare recorded outcomes', 'link full', false, `aria-label="Compare recorded outcomes · ${site}, deal ${seed}"`)}
    </section>`,
    )
    .join('')
  return `<p>Take over in winter 2. Choose a company that signed the Dividend or Commission in its first winter. Edit the plan and play the last eight fires.</p>
    ${situations}
    <p>Each recorded pair plays the same unrestricted campaign twice. Only one construction order changes. Sales, purchases and crew assignments stay fixed, even if some water goes unused.</p>
    <p class="note">Starting or comparing replaces only the Two cities save.</p>`
}

export function dispatchIntro() {
  return `<div class="case-banner">${detail(finished('B5', 'warehouse', 1))}${detail(finished('C3', 'warehouse', 2))}${detail(finished('D5', 'cistern', 2))}</div>
    <h3>Three roofs need water</h3>
    <p>Year 3, round 4. You signed the Dividend. Your warehouses at B5 and C3 now stand on either side of a fire route. The cistern at D5 supplies one unit to C5.</p>
    <p>Three policies end the draw before a single crew arrives. Each of B4, C5 and D3 needs one more unit. Only two have insurance.</p>
    <p class="note">Tap <b>Emergency</b>, then a roof. Each unit costs £2. Follow the arrows before you commit. You can hold water for a later wave.</p>
    ${btn('!dispatch-start', 'Play this hand', 'go full')}
    <p class="slot-note">Compare the responses after the fire. Starting replaces only the Two water orders save.</p>`
}

export function responseReport(s: State) {
  const waves = s.history.at(-1)!.waves
  const cost = waves.reduce((n, w) => n + 2 * w.paid, 0)
  const claims = waves.reduce((n, w) => n + w.claims, 0)
  const orders = waves.flatMap((w) => w.moves.map(([, p]) => `${p} in wave ${w.wave}`))
  const results = firstWaveResponses().map(({ sites, burned, claims, cash }) => {
    const chosen = sites.every((p) => waves[0]!.moves.some(([, q]) => q === p))
    return `<section class="water-result${chosen ? ' same-order' : ''}">
     ${chosen ? '<small>Your choice</small>' : ''}
     <h3>Water at ${sites.join(' and ')}</h3>
     <p>Burned · ${burned.map((wave) => wave.join(' + ')).join(' → ')}</p>
     ${row(money(claims) + ' claims', money(cash) + ' left')}</section>`
  })
  return `<h3>Your response</h3>
    <p>${orders.join(' · ') || 'No water ordered'}</p>
    ${row(money(cost) + ' water · ' + money(claims) + ' claims', money(s.cash) + ' left')}
    <p>Compare three ways to spend £4 in wave 1 with the same hand. Each arrow marks a new wave.</p>
    ${results.join('')}
    <p class="note"><b>C5 is uninsured.</b> If it burns, fire reaches the warehouse at B5 and the yard at C4. Even a roof you saved at B4 can catch again.</p>
    <div class="actions water-actions">${btn('!close', 'Keep result')}${go('!dispatch-start', 'Try again')}</div>`
}
