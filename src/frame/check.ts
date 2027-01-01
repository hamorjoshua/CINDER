import './check.css'

/** A stand-in for a game that has not been started. It reports whether each fix is working on this device. */
export function showCheck(main: HTMLElement) {
  main.innerHTML = `
    <div class="frame-check">
      <h2>Nothing is built here yet</h2>
      <p>This page shows what the frame is doing on this device.</p>
      <dl></dl>
      <h2>Scrolling</h2>
      <p>The list should stop dead at both ends, with no bounce.</p>
      <ol>${Array.from({ length: 30 }, (_, i) => `<li>Line ${i + 1} of 30</li>`).join('')}</ol>
    </div>`
  const list = main.querySelector('dl')!
  const update = async () => {
    const rows = await readings()
    list.replaceChildren(
      ...rows.map(([term, value, right = true]) => {
        const row = document.createElement('div')
        const dt = document.createElement('dt')
        const dd = document.createElement('dd')
        dt.textContent = term
        dd.textContent = value
        if (!right) dd.className = 'wrong'
        row.append(dt, dd)
        return row
      }),
    )
  }
  update()
  setInterval(() => document.hidden || update(), 1000)
}

type Reading = [term: string, value: string, right?: boolean]

async function readings(): Promise<Reading[]> {
  const installed = matchMedia('(display-mode: standalone)').matches
  const [strip, buffer] = [measure('var(--t)'), measure('var(--buffer)')]
  const scope = new URL('./', document.baseURI).href
  const versions = 'caches' in window ? (await caches.keys()).filter((key) => key.includes(`:${scope}:`)) : []
  const updating = !document.querySelector<HTMLElement>('#game-update')?.hidden
  const rows: Reading[] = [
    ['Opened as', installed ? 'Installed game' : 'Browser tab'],
    ['Status bar', `${strip}px`],
    ['Buffer below it', `${buffer}px`],
  ]
  if (installed) {
    const height = Math.round(document.body.getBoundingClientRect().height)
    const screenHeight = matchMedia('(orientation: portrait)').matches
      ? Math.max(screen.width, screen.height)
      : Math.min(screen.width, screen.height)
    rows.push(['Page and screen height', `${height} and ${screenHeight}px`, height >= screenHeight - 1])
  }
  if (!versions.length) rows.push(['Offline copy', 'Not saved yet'])
  else {
    // Two is normal only while an update waits to be loaded.
    rows.push(['Versions stored', String(versions.length), versions.length <= (updating ? 2 : 1)])
    rows.push(['Version', versions.at(-1)!.split(':').at(-1)!])
  }
  return rows
}

function measure(length: string) {
  const probe = document.createElement('div')
  probe.style.cssText = `position:absolute;visibility:hidden;height:${length}`
  document.body.append(probe)
  const height = Math.round(probe.getBoundingClientRect().height)
  probe.remove()
  return height
}
