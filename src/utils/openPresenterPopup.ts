const PRESENTER_PATH = '/presenter.html'

let popup: Window | null = null

/** Opens the presenter window, or keeps the one already open. Returns false if it was blocked. */
export function openPresenterPopup(): boolean {
  if (popup && !popup.closed) return true

  // An empty URL finds our window by name without reloading it, even after the controller reloads.
  popup = window.open('', 'ScripturePresenter', 'popup=yes,width=1280,height=720')
  if (popup && popup.location.pathname !== PRESENTER_PATH) popup.location.href = PRESENTER_PATH
  return popup !== null
}
