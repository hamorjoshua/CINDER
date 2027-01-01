import './frame.css'

const installed = () => matchMedia('(display-mode: standalone)').matches

/** Call once, before drawing the game. */
export function start() {
  if (installed()) followScreenHeight()
  if (import.meta.env.PROD && 'serviceWorker' in navigator) keepUpdated().catch(() => {})
}

async function keepUpdated() {
  const worker = navigator.serviceWorker
  const scope = new URL('./', document.baseURI).href
  const existing = await worker.getRegistration(scope)
  const registration =
    existing?.scope === scope ? existing : await worker.register('./sw.js', { updateViaCache: 'none' })
  const { notice, button } = updateNotice()
  let requested = false

  const showUpdate = () => {
    notice.hidden = !(worker.controller && registration.waiting)
  }
  const watchInstallation = () => registration.installing?.addEventListener('statechange', showUpdate)
  registration.addEventListener('updatefound', watchInstallation)
  watchInstallation()
  showUpdate()

  function loadUpdate() {
    if (!registration.waiting) return showUpdate()
    requested = true
    registration.waiting.postMessage('activate-update')
  }
  button.addEventListener('click', loadUpdate)
  worker.addEventListener('controllerchange', () => {
    if (requested) location.reload()
    else showUpdate()
  })

  // The installed game takes a waiting update as it opens, before anyone has started playing.
  if (registration.waiting && installed()) loadUpdate()
  // Delete what earlier versions left behind, unless an update is already on its way in.
  if (!requested && !registration.installing && !registration.waiting) worker.controller?.postMessage('clean-caches')
  if (existing && !requested) registration.update().catch(() => {})
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) registration.update().catch(() => {})
  })
}

function updateNotice() {
  const notice = document.createElement('aside')
  notice.id = 'game-update'
  notice.hidden = true
  const text = document.createElement('span')
  text.role = 'status'
  text.textContent = 'A new version is ready.'
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = 'Load update'
  notice.append(text, button)
  document.body.prepend(notice)
  return { notice, button }
}

/* iOS 26 can report an installed game's window as shorter than the screen by the height of the status bar, which
   leaves an empty band at the bottom. frame.css stretches the page to the real height published here. */
function followScreenHeight() {
  // Phones only. An iPad window can be smaller than its screen.
  if (Math.min(screen.width, screen.height) > 500) return
  const publish = () => {
    const portrait = matchMedia('(orientation: portrait)').matches
    const height = (portrait ? Math.max : Math.min)(screen.width, screen.height)
    document.documentElement.style.setProperty('--screen-h', `${height}px`)
  }
  publish()
  addEventListener('resize', publish)
}
