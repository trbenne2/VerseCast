import type { Slide } from "../App";


export default function SlideList({ slides, onDelete }: { slides: Slide[]; onDelete: (id: string) => void }) {
  return (
    <ul className="space-y-2">
      {slides.map((s, i) => (
        <li key={s.id} className="flex justify-between border rounded p-3">
          <div>
            <div className="font-medium">{s.ref}</div>
            <div className="text-sm opacity-80 truncate max-w-[36ch]">{s.text}</div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs opacity-60">#{i + 1}</span>
            <button className="border rounded px-2 py-1" onClick={() => onDelete(s.id)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  )
}
