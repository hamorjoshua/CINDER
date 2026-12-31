import {
  inspection,
  plots,
  policyReach,
  projection,
  publicSite,
  winterPreview,
  year,
  type State,
} from '../engine/index.ts'
import { btn } from './controls.ts'

// Check the same map the player sees, including unsigned winter projects and
// losses projected from the current wave. Do not include possible later burns.
function reach(s: State, losses?: string[]) {
  const winter = s.phase === 'winter'
  const wave = s.phase === 'wave' && !s.result
  const city = winter ? winterPreview(s) : s
  const lost = wave ? (losses ?? projection(s).lost) : []
  const target = inspection({ ...s, round: year(s.round + Number(winter)) * 8 })
  return { ...policyReach(city, lost), target, city, wave, winter }
}

export function reachWarning(s: State, losses: string[]) {
  const { count, target } = reach(s, losses)
  if (count >= target) return ''
  const when = s.mode === 'campaign' ? 'year end' : 'the final inspection'
  return `Only ${count} buildings remain connected. You need ${target} policies by ${when}.`
}

export function reachLink(s: State, always = false) {
  const { isolated, count, standing, target } = reach(s)
  if (!always && !isolated.length && count >= target) return ''
  const remark = count < target ? ' · Need ' + target : ''
  return btn(
    '?reach',
    `Policy reach · ${count} of ${standing} buildings${remark}`,
    'link reach-link' + (count < target ? ' short' : ''),
  )
}

export function reachPanel(s: State): [string, string] {
  const { count, standing, isolated, distance, city, wave, winter, target } = reach(s)
  const squares = plots.map((p) => {
    const steps = distance.get(p)
    const permanent = publicSite(p, city.works)
    const type = permanent
      ? 'public'
      : steps === 0
        ? 'insured'
        : steps === 1
          ? 'next-sale'
          : steps
            ? 'linked'
            : isolated.includes(p)
              ? 'isolated'
              : 'vacant'
    const label = type === 'public' ? city.works[p] : type === 'next-sale' ? 'eligible' : type
    return `<span class="site-${type}" aria-label="${p} ${label}">${p}</span>`
  })
  const context = wave ? 'After this wave' : winter ? 'After winter' : 'On this map'
  const network = isolated.length
    ? '<p class="note">Cut off · ' +
      isolated.join(', ') +
      '. These addresses have no path to a policy' +
      (s.mode === 'campaign' ? ' or public square' : '') +
      '.</p>'
    : ''
  const goal = s.mode === 'campaign' ? 'Year-end target' : 'Final inspection'
  return [
    'Policy reach',
    `<h3>${context} · ${count} of ${standing} buildings</h3>
    <p class="${count < target ? 'bad' : ''}">${goal} · ${target} policies.</p>
    <div class="reach-map">${squares.join('')}</div>
    <div class="reach-key"><span class="site-insured">Insured</span><span class="site-next-sale">Eligible</span>
    <span class="site-linked">Connected</span><span class="site-isolated">Cut off</span><span class="site-vacant">Firebreak</span>
    ${s.mode === 'campaign' ? '<span class="site-public">Public site</span>' : ''}</div>` +
      network +
      '<p>Sales spread one street per round from existing policies, including across Grand Avenue. Uninsured buildings can connect a district if you insure them in sequence.</p>' +
      (s.mode === 'campaign'
        ? '<p>A public square also lets you sell next door. A cistern protects its neighbors but cannot start a chain of sales.</p>'
        : '') +
      '<p class="note">Reach counts connected buildings. Cash, demand, future fires and rounds left can limit actual sales.</p>',
  ]
}
