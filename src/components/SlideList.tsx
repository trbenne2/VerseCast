import type { Slide } from '../state'

export default function SlideList({
  slides,
  selectedId,
  live,
  blackout,
  onSelect,
  onDelete,
}: {
  slides: Slide[]
  selectedId: string | null
  live: Slide | null
  blackout: boolean
  onSelect: (id: string) => void
  onDelete: (id: string) => void
}) {
  return (
    <ul className="space-y-2">
      {slides.map((s, i) => (
        <li
          key={s.id}
          className={`flex items-center gap-2 border rounded p-3 ${
            s.id === selectedId ? 'border-blue-600 bg-blue-50' : ''
          }`}
        >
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
