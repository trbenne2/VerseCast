import { useState } from 'react'

export default function VerseInput({ onAdd }: { onAdd: (value: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <div className="flex gap-2">
      <input
        className="flex-1 border rounded px-3 py-2"
        placeholder="e.g., John 1:1 or Ps 23:4"
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { onAdd(value); setValue('') } }}
      />
      <button className="border rounded px-3 py-2" onClick={() => { onAdd(value); setValue('') }}>Add</button>
    </div>
  )
}
