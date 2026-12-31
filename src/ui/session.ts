import '../frame/frame.css'
import './style.css'
import { start } from '../frame/start.ts'
import { resume, seasons, type Season, type State } from '../engine/index.ts'
import { review } from '../engine/history.ts'
import { decision, decisions, replayFrom } from '../engine/decisions.ts'

export const btn = (action: string, text: string, css = '', disabled = false, attr = '') =>
  `<button data-a="${action}" class="${css}" ${disabled ? 'disabled' : ''} ${attr}>${text}</button>`
export const go = (action: string, label: string, disabled = false) =>
  btn(action, label, 'go', disabled)
export const stat = (label: string, value: string | number) =>
  `<div><small>${label}</small><strong>${value}</strong></div>`
export const head = (tag: string, title: string, hint = '') =>
  `<div class="heading"><small>${tag}</small><h2>${title}</h2>${hint ? `<p>${hint}</p>` : ''}</div>`
export const row = (title: string, value: string | number = '') =>
  `<div class="row"><span>${title}</span><b>${value}</b></div>`
export const money = (n: number) => (n < 0 ? '−£' + Math.abs(n) : '£' + n)
export const sign = (n: number) => (n > 0 ? '+' : '') + money(n)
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
  let state = g.initial(fresh(), 'standard', 'crosswinds'),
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
      localStorage.setItem(key, JSON.stringify({ state, undo }))
    } catch {
      volatile = true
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
    el('header').innerHTML =
      `<div class="nav"><h1>${g.name}</h1>${btn('!season', seasons[state.season] + '<svg viewBox="0 0 12 7" aria-hidden="true"><path d="m1 1 5 5 5-5" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>', 'season-switch', false, 'aria-label="Change season, currently ' + seasons[state.season] + '"')}${tool('undo', 'Undo selection', !undo.length)}${tool('log', 'Ledger')}${tool('book', 'How to play')}${tool('new', 'New game')}</div>`
    el('#top').innerHTML = `<div class="stats">${g.top(view)}</div>`
    el('#board').innerHTML = g.board(view)
    el('#bottom').dataset.phase = state.result ? 'result' : state.phase
    el('#bottom').innerHTML = state.result ? g.ending(state, view) : g.panel(state)
    if (volatile) say('Device storage is unavailable. This session is temporary.')
  }
  function begin(next: State) {
    modal.close()
    state = next
    viewedRound = 0
    undo = []
    save()
    render()
    el('main').scrollTop = 0
    el('#bottom').scrollTop = 0
  }
  function menu(action: string) {
    if (action === '!close') modal.close()
    if (action.startsWith('!round:') && state.result) {
      viewedRound = Number(action.slice(7))
      render()
      el('#bottom').scrollTop = 0
      el(`button[data-a="${action}"]`).focus({ preventScroll: true })
    }
    if (action === '!replay' && state.result) {
      const round = currentView().round
      open(
        'Replay round ' + round + '?',
        `<p>Start a new run at sales in round ${round}. Earlier choices stay the same. Keep the selected policies for the same hand, or change them.</p>
        <p class="note">Replaying replaces this save. The previous city and balances will appear for comparison when you finish.</p>
        <div class="actions">${btn('!close', 'Cancel')}${go('!replay-start', 'Start replay')}</div>`,
      )
    }
    if (action === '!replay-start' && state.result) {
      try {
        begin(replayFrom(state, currentView().round))
      } catch {
        modal.close()
        say('Could not reconstruct this round. Your save is unchanged.')
      }
    }
    if (action === '!book')
      open(
        'How to play',
        g.rules +
          `<h3>Playing on this device</h3><p>Progress saves after each move. Undo edits until you reveal cards or commit a decision. Use New game to choose a season, deal or rule set. Tap the season name to reuse the current deal. When a season ends, select a round in City history to replay it and compare the two cities.</p>`,
      )
    if (action === '!log')
      open(
        'Ledger',
        `<small>${seasons[state.season]} · ${g.modes[state.mode]} · Deal ${state.rng.seed}</small><p>${volatile ? 'Temporary session' : 'Saved on this device'}</p>` +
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
        `<p>Take over a Standard game at a recorded draw. Choosing a deal replaces your current save.</p>
        <div class="group">${choices.join('')}</div>${btn('!new', 'New game options', 'link')}`,
      )
    }
    if (action.startsWith('!case:')) begin(decision(action.slice(6)))
    if (action === '!new' || action === '!season')
      open(
        'New game',
        `<p>Starting a game replaces this save. Use the same deal number to compare seasons.</p>
    <fieldset class="season-options"><legend>Fire season</legend>
      ${Object.entries(seasons)
        .map(
          ([id, title]) =>
            `<label><input type="radio" name="season" value="${id}" ${id === state.season ? 'checked' : ''}>
        <span><strong>${title}</strong><small>${id === 'original' ? 'The cooperage crossing' : 'Converging fires'}</small></span></label>`,
        )
        .join('')}
    </fieldset>
    <label>Rules<select id="mode">${Object.entries(g.modes)
      .map(
        ([id, label]) =>
          `<option value="${id}" ${state.mode === id ? 'selected' : ''}>${label}</option>`,
      )
      .join('')}</select></label>
    <label>Deal number<input id="seed" inputmode="numeric" value="${action === '!season' ? state.rng.seed : ''}" placeholder="Random" maxlength="10"></label>
    ${btn('!reuse', 'Use current deal · ' + state.rng.seed, 'link')}
    <div class="actions">${btn('!close', 'Cancel')}${go('!start', 'Start game')}</div>
    <div class="case-link">${btn('!cases', 'Play a decision from a recorded deal', 'link')}</div>`,
      )
    if (action === '!reuse') (el('#seed') as HTMLInputElement).value = String(state.rng.seed)
    if (action === '!start') {
      const input = el('#seed') as HTMLInputElement
      const n = input.value === '' ? fresh() : Number(input.value)
      if (!/^\d*$/.test(input.value) || !Number.isInteger(n) || n < 0 || n > 4294967295) {
        input.setCustomValidity('Enter 0 to 4294967295.')
        input.reportValidity()
        return
      }
      const mode = (el('#mode') as HTMLSelectElement).value
      const season = (el('input[name="season"]:checked') as HTMLInputElement).value as Season
      begin(g.initial(n, mode, season))
    }
    if (action === '!undo' && undo.length) {
      state = undo.pop()!
      save()
      render()
    }
    if (action.startsWith('?'))
      open(...g.help(action === '?forecast' ? currentView() : state, action.slice(1)))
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
    if (commit || (state.phase === 'sales' && a.startsWith('plot:'))) {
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
  try {
    const data = JSON.parse(localStorage.getItem(key) || 'null')
    if (data && data.state && data.state.mode in g.modes) {
      state = resume(data.state)
      undo = (data.undo || []).map(resume)
    }
    render()
  } catch {
    state = g.initial(fresh(), 'standard', 'crosswinds')
    undo = []
    render()
    say('Could not resume the saved deal.')
  }
  save()
  start()
}
