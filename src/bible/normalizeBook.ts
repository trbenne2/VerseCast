import { ALIASES } from './aliases'

export function normalizeBook(input: string): string | null {
  if (!input) return null

  // Normalize user input (e.g. " 1   Sam " → "1sam")
  const aliasKey = input.trim().replace(/\s+/g, '').toLowerCase()

  // Try direct alias match (case-insensitive)
  const found = Object.entries(ALIASES).find(([key]) => key.toLowerCase() === aliasKey)
  if (found) return found[1]

  // If not found, try starts-with fuzzy match
  const starts = Object.entries(ALIASES).find(([key]) => key.toLowerCase().startsWith(aliasKey))
  if (starts) return starts[1]

  return null
}
