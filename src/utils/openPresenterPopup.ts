export function openPresenterPopup(): Window | null {
  return (
    window.open(
      '/presenter.html',
      'ScripturePresenter',
      'popup=yes,width=1280,height=720,noopener'
    ) || null
  )
}
