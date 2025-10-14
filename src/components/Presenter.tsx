import React from 'react'
import { useFullscreen } from '../hooks/useFullscreen';
import type { Slide } from '../App';
import type { Dispatch, SetStateAction } from 'react'


export default function Presenter({
  slides, activeIdx, setActiveIdx,
  controls: { fontPx, setFontPx, showRef, setShowRef, padded, setPadded, dark, setDark },
}: {
  slides: Slide[]
  activeIdx: number
  setActiveIdx: Dispatch<SetStateAction<number>>
  controls: {
    fontPx: number
    setFontPx: Dispatch<SetStateAction<number>>
    showRef: boolean
    setShowRef: Dispatch<SetStateAction<boolean>>
    padded: boolean
    setPadded: Dispatch<SetStateAction<boolean>>
    dark: boolean
    setDark: Dispatch<SetStateAction<boolean>>
  }
}) {
  const { targetRef, isFullscreen, enter, exit } = useFullscreen()
  const active = slides[activeIdx]

 React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!isFullscreen) return
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        setActiveIdx(i => Math.min(i + 1, slides.length - 1))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setActiveIdx(i => Math.max(i - 1, 0))
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault()
        isFullscreen ? exit() : enter()
      } else if (e.key === 'Escape') {
        exit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isFullscreen, slides.length, setActiveIdx, enter, exit])

  return (
    <>
      <div className="flex gap-2 items-center mt-4">
        <button className="border rounded px-3 py-2" onClick={() => enter()}>Present</button>
        <label className="text-sm">Font <input type="range" min={32} max={120} step={2} value={fontPx} onChange={e => setFontPx(parseInt(e.target.value))} /></label>
        <label className="text-sm"><input type="checkbox" checked={showRef} onChange={e => setShowRef(e.target.checked)} /> Show ref</label>
        <label className="text-sm"><input type="checkbox" checked={padded} onChange={e => setPadded(e.target.checked)} /> Padding</label>
        <button className="border rounded px-3 py-2" onClick={() => setDark(!dark)}>{dark ? 'Light' : 'Dark'}</button>
      </div>

      <div ref={targetRef} className={`fixed inset-0 z-50 ${isFullscreen ? 'block' : 'hidden'}`}>
        <div className={`${dark ? 'bg-zinc-950 text-zinc-50' : 'bg-white text-zinc-950'} w-full h-full flex flex-col`}>
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button className="border rounded px-3 py-2" onClick={() => setActiveIdx(i => Math.max(i - 1, 0))}>←</button>
              <button className="border rounded px-3 py-2" onClick={() => setActiveIdx(i => Math.min(i + 1, slides.length - 1))}>→</button>
              <span className="text-sm opacity-70">{slides.length ? `${activeIdx + 1}/${slides.length}` : '0/0'}</span>
            </div>
            <div className="flex items-center gap-2">
              <button className="border rounded px-3 py-2" onClick={() => setDark(!dark)}>{dark ? 'Light' : 'Dark'}</button>
              <button className="border rounded px-3 py-2" onClick={() => (isFullscreen ? exit() : enter())}>Fullscreen</button>
              <button className="border rounded px-3 py-2" onClick={exit}>Close</button>
            </div>
          </div>
          <div className={`${padded ? 'p-16' : 'p-6'} flex-1 flex items-center justify-center`}>
            {active ? (
              <div className="max-w-6xl text-center leading-tight" style={{ fontSize: fontPx }}>
                <p className="font-medium">{active.text}</p>
                {showRef && <p className="mt-6 opacity-70 text-base">{active.ref} · KJV</p>}
              </div>
            ) : (
              <div className="opacity-60">No slide</div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
