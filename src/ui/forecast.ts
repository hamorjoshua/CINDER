import {
  inspection,
  needs,
  numberInYear,
  seasonTitle,
  winds,
  winterPreview,
  worksAt,
  year,
  yearSchedule,
  type State,
} from '../engine/index.ts'
import { btn, row } from './controls.ts'

export function calendarButtons(s: State, selected: number) {
  return (
    '<div class="years" role="group" aria-label="Year forecasts">' +
    [1, 2, 3]
      .map((n) =>
        btn(
          '?calendar:' + n,
          seasonTitle(s, n * 8),
          '',
          false,
          `aria-pressed="${n === selected}" aria-label="Year ${n}, ${seasonTitle(s, n * 8)} forecast"`,
        ),
      )
      .join('') +
    '</div>'
  )
}

export function forecastPanel(s: State, requested: number): [string, string] {
  const campaign = s.mode === 'campaign'
  const winter = s.phase === 'winter'
  const current = s.round + Number(winter)
  const n = campaign && [1, 2, 3].includes(requested) ? requested : year(current)
  const start = 8 * (n - 1)
  const available = winter ? winterPreview(s) : s
  let protectedSpark = false
  const rows = yearSchedule(s, start + 1).map(([w, waves, sites], i) => {
    const round = start + i + 1
    const entry = s.history.find((r) => r.round === round)
    const dead = entry?.dead || (round >= current ? available.dead : [])
    const works = entry ? worksAt(s, round) : available.works
    const sparks = sites.split(' ').map((p) => {
      if (dead.includes(p)) return `<s>${p}</s>`
      if (!needs({ [p]: 2 }, works)[p]) {
        protectedSpark = true
        return `<span class="auto-water">${p}*</span>`
      }
      return p
    })
    return `<div class="forecast-row${round === current ? ' current' : ''}">${row(`${numberInYear(round)}. ${winds[w]} ${w} · ${waves} waves`, sparks.join(' '))}</div>`
  })
  const title = seasonTitle(s, start + 1) + ' forecast'
  const target = campaign
    ? row('Year ' + n + ' inspection', inspection({ ...s, round: start + 1 }) + ' policies')
    : ''
  const note = s.result
    ? 'Recorded rounds show the city as each incident began. Unplayed rounds use the selected map.'
    : winter
      ? 'Unplayed fires use the proposed winter plan. Switch projects to see which sparks would return.'
      : campaign
        ? 'Past rounds use their opening maps. Later fires use today’s city. Losses and winter construction can change them.'
        : 'A saved plot remains vulnerable. A burned or demolished plot blocks later sparks.'
  return [
    title,
    (campaign ? calendarButtons(s, n) : '') +
      '<p>Arrows show the wind direction. Crossed-out sparks land on firebreaks.</p>' +
      rows.join('') +
      (protectedSpark
        ? '<p class="auto-water">* Cistern water and resistance stop this spark.</p>'
        : '') +
      target +
      '<p class="note">' +
      note +
      '</p>',
  ]
}
