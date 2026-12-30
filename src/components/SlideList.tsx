import { useState } from 'react'
import type { Slide } from '../state'

export default function SlideList({
  slides,
  selectedId,
  live,
  blackout,
  onSelect,
  onDelete,
  onMove,
}: {
  slides: Slide[]
  selectedId: string | null
  live: Slide | null
  blackout: boolean
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  onMove: (id: string, to: number) => void
}) {
  const [dragged, setDragged] = useState<string | null>(null)

  return (
    // Accepting the drag here stops the browser from animating the slide back to where it was.
    <ul className="space-y-2" onDragOver={(e) => dragged && e.preventDefault()}>
      {slides.map((s, i) => (
        <li
          key={s.id}
          draggable
          onDragStart={() => setDragged(s.id)}
          onDragEnter={() => dragged && onMove(dragged, i)}
          onDragEnd={() => setDragged(null)}
          className={`flex items-center gap-2 border rounded p-3 ${
            s.id === selectedId ? 'border-blue-600 bg-blue-50' : ''
          } ${s.id === dragged ? 'opacity-50' : ''}`}
        >
          <button
            className="cursor-grab px-1 opacity-60"
            aria-label={`Move ${s.ref}`}
            title="Drag, or press ↑ or ↓"
            onKeyDown={(e) => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
              e.preventDefault()
              onMove(s.id, e.key === 'ArrowUp' ? i - 1 : i + 1)
            }}
          >
            ↕
          </button>
          <button
            className="flex-1 min-w-0 text-left"
            aria-pressed={s.id === selectedId}
            onClick={() => onSelect(s.id)}
          >
            <span className="block font-medium">
              {s.ref} <span className="text-xs font-normal opacity-60">{s.version}</span>
            </span>
            <span className="block text-sm opacity-80 truncate">{s.text}</span>
          </button>
          {s.id === live?.id && (
            <span
              className={`rounded px-2 py-0.5 text-xs font-bold text-white ${blackout ? 'bg-zinc-600' : 'bg-red-600'}`}
            >
              {blackout ? 'HIDDEN' : 'LIVE'}
              {/* After switching version, the audience still sees the old one. */}
              {live.version !== s.version && ` ${live.version}`}
            </span>
          )}
          <span className="text-xs opacity-60">#{i + 1}</span>
          <button
            className="border rounded px-2 py-1"
            aria-label={`Delete ${s.ref}`}
            onClick={() => onDelete(s.id)}
          >
            Delete
          </button>
        </li>
      ))}
    </ul>
  )
}
