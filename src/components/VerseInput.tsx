import { useState } from 'react'

export default function VerseInput({
  ready,
  onAdd,
}: {
  ready: boolean
  /** Returns what went wrong, or null if the verse was added. */
  onAdd: (value: string) => string | null
}) {
  const [value, setValue] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const problem = onAdd(value)
        setProblem(problem)
        if (!problem) setValue('')
      }}
    >
      <div className="flex gap-2">
        <input
          className="flex-1 border rounded px-3 py-2"
          aria-label="Verse"
          placeholder="e.g., John 1:1 or Ps 23:1-6"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button className="border rounded px-3 py-2 disabled:opacity-40" disabled={!ready}>
          Add
        </button>
      </div>
      {problem && (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {problem}
        </p>
      )}
    </form>
  )
}
