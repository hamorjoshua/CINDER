import '../frame/frame.css'
import './style.css'
import { start } from '../frame/start.ts'
import {
  resume,
  seasonTitle,
  seasons,
  roundLabel,
  year,
  type Season,
  type State,
} from '../engine/index.ts'
import { review } from '../engine/history.ts'
import {
  opening,
  continuation,
  trialReceipt,
  noSaleRoutes,
  type NoSaleRoute,
  type Trial,
} from '../engine/opening.ts'
import { studyPanel, studyIntro, compareMaps } from './study.ts'
import { games, slots, sample, citiesIntro, slotFor, type Saved, type Slot } from './games.ts'
import { decision, decisions, replayFrom, firstWinter, exampleCity } from '../engine/decisions.ts'

import { btn, go, money } from './controls.ts'

const glyphs: Record<string, string> = {
  undo: 'M9 4 3 10l6 6M3 10h11c9 0 9 10 1 10',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  log: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
  new: 'M5 8a8.5 8.5 0 1 1-1 7M5 3v5h5',
  close: 'M5 5l14 14M19 5 5 19',
}
function tool(action: string, title: string, disabled = false) {
  return btn(
    '!' + action,
    `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[action]}"/></svg>`,
    'tool',
    disabled,
    `aria-label="${title}" title="${title}"`,
  )
}
type Game = {
  name: string
  modes: Record<string, string>
  rules: string
  initial: (seed: number, mode: string, season: Season) => State
  step: (s: State, action: string) => void
  top: (s: State) => string
  board: (s: State) => string
  panel: (s: State) => string
  ending: (final: State, view: State) => string
  help: (s: State, topic: string) => [string, string]
  version: number
}
const el = (id: string) => document.querySelector<HTMLElement>(id)!
export function mount(g: Game) {
  const key = g.name.toLowerCase() + ':play:v' + g.version
  const modal = document.querySelector('dialog')!
  const toast = document.createElement('div')
  toast.id = 'toast'
  toast.setAttribute('role', 'status')
  document.body.append(toast)
  let timer: number,
    volatile = false
  const fresh = () => crypto.getRandomValues(new Uint32Array(1))[0]!
  // Keep the original storage key for players upgrading mid-season.
  const storageKey = (id: Slot) => (id === 'season' ? key : key + ':' + id)
  let state = g.initial(fresh(), 'campaign', 'crosswinds'),
    slot: Slot = 'campaign',
    trial: Trial | undefined,
    pendingStart: State | undefined,
    undo: State[] = [],
    viewedRound = 0
  const say = (message: string) => {
    window.clearTimeout(timer)
    toast.textContent = message
    timer = window.setTimeout(() => {
      toast.textContent = ''
    }, 3600)
  }
  const save = () => {
    try {
      localStorage.setItem(storageKey(slot), JSON.stringify({ state, undo, trial }))
      localStorage.setItem(key + ':active', slot)
      volatile = false
    } catch {
      volatile = true
    }
  }
  function load(id: Slot): Saved | undefined {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey(id)) || 'null')
      if (!data?.state || !Object.hasOwn(g.modes, data.state.mode)) return
      return {
        state: resume(data.state),
        undo: (data.undo || []).map(resume),
        trial: id === 'study' ? data.trial : undefined,
      }
    } catch {
      return
    }
  }
  const open = (title: string, body: string) => {
    modal.innerHTML = `<div class="bar"><h2 id="dialog-title">${title}</h2>${tool('close', 'Close')}</div><article>${body}</article>`
    if (!modal.open) modal.showModal()
    modal.scrollTop = 0
  }
  const currentView = () => (state.result ? review(state, viewedRound || state.round) : state)
  function render() {
    const view = currentView()
    const season = trial
      ? 'Opening test'
      : view.mode === 'campaign'
        ? 'Year ' + year(view.round) + ' · ' + seasonTitle(view)
        : seasonTitle(view)
    const studyResult = trial && (state.phase === 'office' || state.result)
    el('header').innerHTML =
      `<div class="nav"><h1>${g.name}</h1>${btn('!season', season + '<svg viewBox="0 0 12 7" aria-hidden="true"><path d="m1 1 5 5 5-5" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>', 'season-switch', false, 'aria-label="Change season, currently ' + season + '"')}${tool('undo', 'Undo selection', !undo.length)}${tool('log', 'Ledger')}${tool('book', 'How to play')}${tool('new', 'New game')}</div>`
    el('#top').innerHTML = `<div class="stats">${g.top(view)}</div>`
    el('#board').innerHTML = g.board(view)
    el('#bottom').dataset.phase =
      studyResult && trial?.first ? 'study' : state.result ? 'result' : state.phase
    el('#bottom').innerHTML =
      trial && studyResult
        ? studyPanel(state, trial)
        : state.result
          ? g.ending(state, view)
          : (trial
              ? '<small class="trial-label">' +
                (trial.first ? 'Opening 2 of 2 · D2 sold' : 'Opening 1 of 2 · Choose your sales') +
                '</small>'
              : '') + g.panel(state)
    if (volatile) say('Device storage is unavailable. This session is temporary.')
  }
  function begin(next: State, id = slotFor(next), record?: Trial, frames: State[] = [], round = 0) {
    modal.close()
    state = next
    slot = id
    trial = record
    viewedRound = round
    undo = frames
    save()
    render()
    el('main').scrollTop = 0
    el('#bottom').scrollTop = 0
  }
  const choice = (name: string) =>
    document.querySelector<HTMLInputElement>('input[name="' + name + '"]:checked')?.value
  const selectedMode = () =>
    choice('length') === 'campaign' ? 'campaign' : (el('#mode') as HTMLSelectElement).value
  function describeMode() {
    const mode = selectedMode()
    el('#replace-slot').textContent =
      slots[mode === 'campaign' || mode === 'confidence' || mode === 'reserve' ? mode : 'season']
    modal.querySelectorAll<HTMLElement>('[data-rule]').forEach((p) => {
      p.hidden = p.dataset.rule !== mode
    })
  }
  modal.addEventListener('change', () => {
    if (modal.querySelector('#mode')) describeMode()
  })
  function menu(action: string) {
    if (action === '!close') {
      pendingStart = undefined
      modal.close()
    }
    if ((action.startsWith('!round:') || action.startsWith('!year:')) && state.result) {
      const top = el('#bottom').scrollTop
      viewedRound = Number(action.split(':')[1])
      render()
      // Keep the timeline under the player's finger when comparing rounds.
      el('#bottom').scrollTop = top
      el(`button[data-a="${action}"]`).focus({ preventScroll: true })
    }
    if ((action === '!replay' || action === '!winter-replay') && state.result) {
      const round = currentView().round
      const winter = action === '!winter-replay'
      open(
        winter
          ? 'Revisit winter ' + year(round) + '?'
          : 'Replay ' + roundLabel(state, round).toLowerCase() + '?',
        `<p>${winter ? 'Review the previous plan before spending. Change any project or leave the lots empty.' : 'Earlier choices stay the same. Keep the selected policies for the same hand, or change them.'}</p>
        <p class="note">Replaying replaces this save. The previous city and balances will appear for comparison when you finish.</p>
        <div class="actions">${btn('!close', 'Cancel')}${go(winter ? '!winter-start' : '!replay-start', 'Start replay')}</div>`,
      )
    }
    if ((action === '!replay-start' || action === '!winter-start') && state.result) {
      try {
        const winter = action === '!winter-start'
        const round = currentView().round
        begin(replayFrom(state, winter ? year(round) * 8 : round, winter), slot)
      } catch {
        modal.close()
        say('Could not reconstruct this round. Your save is unchanged.')
      }
    }
    if (action === '!book')
      open(
        'How to play',
        g.rules +
          `<h3>Playing on this device</h3><p>Progress saves after each move. Undo edits until you reveal cards or commit a decision. Use New game to choose a season, deal or rule set. Tap the season name to reuse the current deal. Each experiment, the campaign and the recorded winter have their own save. Standard, City charter and Drought share the single-season save. When a game ends, select a round in City history to replay it and compare the two cities.</p>`,
      )
    if (action === '!log')
      open(
        'Ledger',
        `<small>${seasonTitle(state)} · ${g.modes[state.mode]} · Deal ${state.rng.seed}</small><p>${volatile ? 'Temporary session' : 'Saved on this device'}</p>` +
          (state.log.length
            ? state.log
                .slice()
                .reverse()
                .map((t) => `<p class="entry">${t}</p>`)
                .join('')
            : '<p>Your first decision will appear here.</p>'),
      )
    if (action === '!cases') {
      const choices = Object.entries(decisions).map(([seed, item]) =>
        btn(
          '!case:' + seed,
          `<small>${seasons[item.season]} · Deal ${seed} · Round ${item.rounds.length}</small><strong>${item.title}</strong><span>${item.brief}</span>`,
          'case',
        ),
      )
      open(
        'Play a decision',
        `<p>Take over a Standard game at a recorded draw. Choosing a deal replaces only the Single season save.</p>
        <div class="group">${choices.join('')}</div>${btn('!new', 'New game options', 'link')}`,
      )
    }
    if (action.startsWith('!case:')) begin(decision(action.slice(6)))
    if (action === '!new' || action === '!season') {
      open('Games & saves', games(state, g.modes, action === '!season', slot, load))
      describeMode()
    }
    if (action.startsWith('!resume:')) {
      const id = action.slice(8) as Slot
      const data = load(id)
      if (data) begin(data.state, id, data.trial, data.undo)
    }
    if (action === '!sign' && state.phase === 'winter') open(...g.help(state, 'sign'))
    if (action === '!begin' && state.phase === 'winter') {
      const next = structuredClone(state)
      try {
        g.step(next, 'begin')
      } catch (error) {
        modal.close()
        say((error as Error).message)
        return
      }
      begin(next, slot)
    }
    if (action === '!saves') {
      const first = modal.querySelector<HTMLButtonElement>('.save-slot')
      first?.focus({ preventScroll: true })
      el('#other-saves').scrollIntoView({ block: 'start' })
    }
    if (action === '!cities') open('Two cities · Deal 0', citiesIntro())
    if (action === '!example:public' || action === '!example:warehouse') {
      const city = exampleCity(action === '!example:public' ? 'public' : 'warehouse')
      begin(city, 'cities', undefined, [], state.previous?.example ? viewedRound : 0)
    }
    if (action === '!sample') open('Try reconstruction', sample())
    if (action === '!sample-start') begin(firstWinter(), 'winter')
    if (action === '!study') open('Drought opening', studyIntro())
    if (action === '!study-start') begin(opening(), 'study', {})
    if (action === '!practice:B1' || action === '!practice:C2')
      begin(continuation(action === '!practice:B1' ? 'B1' : 'C2'), 'practice')
    if (action === '!study-fixed' && trial)
      begin(opening(true), 'study', { first: state.history[0]! })
    if (action === '!study-answer' && trial?.first) {
      const spark = choice('spark'),
        cart = choice('cart')
      if (!spark || !cart) return say('Choose both predictions first.')
      begin(state, 'study', { first: trial.first, prediction: { spark, cart } })
    }
    if (action.startsWith('!maps:') && trial?.prediction) {
      const [, route, round] = action.split(':')
      if (route && Object.hasOwn(noSaleRoutes, route)) {
        open('Three opening maps', compareMaps(route as NoSaleRoute, round === '3' ? 3 : 1))
        modal
          .querySelector<HTMLButtonElement>(`[data-a="${action}"]`)
          ?.focus({ preventScroll: true })
      }
    }
    if (action === '!study-download' && trial?.prediction) {
      const result = trialReceipt(trial, state.history[0]!)
      const data = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' })
      const link = document.createElement('a')
      link.download = 'cinder-opening.json'
      link.href = URL.createObjectURL(data)
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    }
    if (action === '!reuse') (el('#seed') as HTMLInputElement).value = String(state.rng.seed)
    if (action === '!replace' && pendingStart) {
      const next = pendingStart
      pendingStart = undefined
      begin(next)
    }
    if (action === '!start') {
      const input = el('#seed') as HTMLInputElement
      const n = input.value === '' ? fresh() : Number(input.value)
      if (!/^\d*$/.test(input.value) || !Number.isInteger(n) || n < 0 || n > 4294967295) {
        input.setCustomValidity('Enter 0 to 4294967295.')
        input.reportValidity()
        return
      }
      const mode = selectedMode()
      const season = (el('input[name="season"]:checked') as HTMLInputElement).value as Season
      const next = g.initial(n, mode, season)
      const id = slotFor(next)
      const existing = load(id)?.state
      if (
        existing &&
        !existing.result &&
        (existing.round > 1 || existing.phase !== 'sales' || existing.sales.length)
      ) {
        pendingStart = next
        const place =
          existing.phase === 'winter' ? 'Winter ' + year(existing.round) : roundLabel(existing)
        open(
          'Replace this game?',
          `<h3>${slots[id]}</h3>
        <p>Deal ${existing.rng.seed} · ${place} · ${money(existing.cash)}</p>
        <p class="note">Starting deal ${n} will replace this unfinished game. All other saves stay on this device.</p>
        <div class="actions">${btn('!close', 'Keep game')}${go('!replace', 'Replace game')}</div>`,
        )
      } else begin(next)
    }
    if (action === '!undo' && undo.length) {
      state = undo.pop()!
      save()
      render()
    }
    if (action.startsWith('?'))
      open(...g.help(action.startsWith('?plot:') ? state : currentView(), action.slice(1)))
  }
  document.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-a]')
    const a = target?.dataset.a
    if (!a) return
    if (a.startsWith('!') || a.startsWith('?')) return menu(a)
    if (state.result) return
    const next = structuredClone(state)
    try {
      g.step(next, a)
    } catch (error) {
      say((error as Error).message)
      return
    }
    const commit = state.lock !== next.lock || !!next.result
    if (commit) undo = []
    else undo = [...undo.slice(-19), state]
    state = next
    save()
    render()
    if (state.phase === 'winter' && a.startsWith('build:')) {
      // Make the changed forecast and highlights visible on short screens.
      el('#bottom').scrollTop = 0
      if (matchMedia('(max-width: 819px) and (orientation: portrait)').matches)
        el('main').scrollTop = Math.max(
          0,
          el('.impact').getBoundingClientRect().top + el('main').scrollTop - innerHeight + 130,
        )
    }
    if (commit || (['sales', 'winter'].includes(state.phase) && a.startsWith('plot:'))) {
      el('main').scrollTop = 0
      el('#bottom').scrollTop = 0
    }
    if (e.detail === 0) {
      const match = Array.from(document.querySelectorAll<HTMLButtonElement>('button[data-a]')).find(
        (b) => b.dataset.a === a,
      )
      ;(match || el('#bottom')).focus({ preventScroll: true })
    }
  })
  el('#bottom').setAttribute('aria-live', 'polite')
  el('#bottom').tabIndex = -1
  function restore() {
    let active: Slot = 'season'
    try {
      const savedId = localStorage.getItem(key + ':active') as Slot | null
      if (savedId && Object.hasOwn(slots, savedId)) active = savedId
    } catch {
      volatile = true
    }
    // A missing active save must never replace another valid campaign with
    // a fresh one. Upgrade old single-season frames before the first write.
    for (const id of new Set([active, ...(Object.keys(slots) as Slot[])])) {
      const saved = load(id)
      if (!saved) continue
      try {
        slot = id
        state = saved.state
        undo = saved.undo
        trial = saved.trial
        render()
        if (id !== active) say('Resumed the ' + slots[id] + ' save.')
        return
      } catch {
        // Keep checking the other independent games.
      }
    }
    slot = 'campaign'
    state = g.initial(fresh(), 'campaign', 'crosswinds')
    trial = undefined
    undo = []
    render()
  }
  restore()
  save()
  start()
}
