const dateFmt = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long' })
const dateTimeFmt = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
const weekdayFmt = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

export const formatDate = (ts: number) => dateFmt.format(ts)
export const formatDateTime = (ts: number) => dateTimeFmt.format(ts)
export const formatToday = (ts = Date.now()) => weekdayFmt.format(ts)

/** Deterministisch mischen (gleiche Aufgabe = gleiche Reihenfolge), nie in Lösungsreihenfolge */
export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  const rnd = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  if (out.length > 1 && out.every((x, i) => x === items[i])) out.push(out.shift()!)
  return out
}
