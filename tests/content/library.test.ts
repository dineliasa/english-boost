import { describe, expect, it } from 'vitest'
import { loadLibrary } from '@/content/library'
import { PLACEMENT_AREAS } from '@/content/schema'
import { TOPICS, type TopicInfo } from '@/content/topics'
import { checkOrder, checkText } from '@/engine/answer'
import { expand } from '@/content/expand'

/**
 * Qualitätsprüfung der Aufgabenbibliothek. Läuft vor jedem Build (npm run check:content).
 * loadLibrary wirft bei Schemafehlern mit genauer Fundstelle.
 */
const lib = loadLibrary()

describe('Bibliothek', () => {
  it('lädt und entspricht dem Schema', () => expect(lib.exercises.length).toBeGreaterThan(0))

  it('IDs sind eindeutig', () => {
    for (const list of Object.values(lib)) {
      const ids = (list as { id: string }[]).map((x) => x.id)
      expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
    }
  })

  it('jede Aufgabe gehört zu einem bekannten Thema', () => {
    for (const e of lib.exercises) expect(Object.keys(TOPICS), e.id).toContain(e.topic)
  })

  it('jede hinterlegte Lösung besteht die eigene Prüfung', () => {
    for (const e of lib.exercises) {
      if (e.type === 'text') {
        for (const a of e.answers) expect(checkText(a, e.answers, { caseSensitive: e.caseSensitive }).verdict, `${e.id}: ${a}`).toBe('correct')
        if (e.bookForm) expect(checkText(e.bookForm, e.answers).verdict, `${e.id}: Buchform muss akzeptiert sein`).toBe('correct')
      }
      if (e.type === 'order') {
        expect(checkOrder(e.tokens, e.tokens, e.alternatives), e.id).toBe('correct')
        // Jede Alternative muss genau aus den vorhandenen Bausteinen bestehen
        const bag = (s: string) => s.toLowerCase().split(/\s+/).sort().join(' ')
        for (const alt of e.alternatives) expect(bag(alt), `${e.id}: Alternative "${alt}" passt nicht zu den Bausteinen`).toBe(bag(e.tokens.join(' ')))
      }
      if (e.type === 'choice') {
        expect(e.correctIndex, e.id).toBeLessThan(e.options.length)
        expect(new Set(e.options.map((o) => o.trim().toLowerCase())).size, `${e.id}: doppelte Optionen`).toBe(e.options.length)
      }
    }
  })

  it('falsche Auswahl-Optionen werden nicht als richtig gewertet', () => {
    for (const e of lib.exercises) {
      if (e.type !== 'choice') continue
      e.options.forEach((o, i) => {
        if (i !== e.correctIndex) expect(o, e.id).not.toBe(e.options[e.correctIndex])
      })
    }
  })

  it('Lücken-Aufgaben enthalten eine Lücke', () => {
    for (const e of lib.exercises) {
      if (/(^|\s)(setze|lücke)/i.test(e.instruction)) expect(e.prompt, e.id).toContain('___')
    }
  })

  it('Querverweise zeigen auf vorhandene Aufgaben', () => {
    const ids = new Set(lib.exercises.map((e) => e.id))
    for (const m of lib.grammar) for (const id of [...m.practice, ...m.check]) expect(ids.has(id), `${m.id} → ${id}`).toBe(true)
    for (const t of lib.reading) for (const id of t.questions) expect(ids.has(id), `${t.id} → ${id}`).toBe(true)
  })
})

describe('Einstufungstest-Pool', () => {
  const pool = lib.exercises.filter((e) => e.id.startsWith('pl.'))
  it.each(PLACEMENT_AREAS)('Bereich %s hat pro Stufe mindestens 4 Aufgaben', (area) => {
    for (let level = 1; level <= 5; level++) {
      const n = pool.filter((e) => e.competency === area && e.difficulty === level).length
      expect(n, `${area} Stufe ${level}`).toBeGreaterThanOrEqual(4)
    }
  })
})

describe('Musterexpansion', () => {
  it('schreibt verschachtelte und optionale Teile aus', () => {
    expect(expand('I am {twelve|12}{ years old|}').sort()).toEqual(['I am 12', 'I am 12 years old', 'I am twelve', 'I am twelve years old'])
    expect(expand('{a {b|c}|d} e').sort()).toEqual(['a b e', 'a c e', 'd e'])
  })
})

describe('Vokabeln', () => {
  it('englische Wörter sind eindeutig', () => {
    const en = lib.vocabulary.map((v) => v.en.toLowerCase())
    expect(en.filter((x, i) => en.indexOf(x) !== i)).toEqual([])
  })
  it('jedes Thema existiert und Beispielsätze sind vollständige Sätze', () => {
    for (const v of lib.vocabulary) {
      expect(Object.keys(TOPICS), v.id).toContain(v.topic)
      expect(v.example, v.id).toMatch(/^[A-Z“"].*[.!?]$/)
    }
  })
  it('jede Vokabel besteht ihre eigene Prüfung in allen Schreibweisen', async () => {
    const { checkVocabEnglish } = await import('@/engine/vocab')
    for (const v of lib.vocabulary) for (const a of [v.en, ...v.enAlternatives]) expect(checkVocabEnglish(a, v).verdict, `${v.id}: ${a}`).toBe('correct')
  })
})

describe('Grammatikmodule', () => {
  const byId = new Map(lib.exercises.map((e) => [e.id, e]))
  it.each(lib.grammar.map((m) => [m.id, m] as const))('%s: 12 Übungen, 8 Kontrollfragen, sauber zugeordnet', (_, m) => {
    expect(m.practice).toHaveLength(12)
    expect(m.check).toHaveLength(8)
    expect(m.practice.filter((id) => m.check.includes(id)), 'Übung und Kontrolle überschneiden sich').toEqual([])
    const topic = (TOPICS as Record<string, TopicInfo>)[m.topic]
    expect(topic, `${m.id}: Thema ${m.topic} fehlt`).toBeDefined()
    expect(topic!.grade, `${m.id}: Klasse von Thema und Modul`).toBe(m.grade)
    const prompts = new Set<string>()
    for (const id of [...m.practice, ...m.check]) {
      const e = byId.get(id)!
      expect(e.competency, id).toBe('grammar')
      expect(e.topic, `${id}: Thema wie Modul`).toBe(m.topic)
      expect(e.errorTag && m.errorTags[e.errorTag], `${id}: Fehlerart ${e.errorTag} ohne Label`).toBeTruthy()
      expect(prompts.has(e.prompt), `${id}: Aufgabe doppelt im Modul`).toBe(false)
      prompts.add(e.prompt)
    }
  })
  it('Reihenfolge je Klasse ist eindeutig', () => {
    const keys = lib.grammar.map((m) => `${m.grade}.${m.order}`)
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([])
  })
  it('Klasse 5 hat alle Wiederholungsthemen', () => {
    const g5 = Object.entries(TOPICS as Record<string, TopicInfo>).filter(([k, t]) => k.startsWith('grammar.') && t.grade === 5).map(([k]) => k)
    expect(lib.grammar.filter((m) => m.grade === 5).map((m) => m.topic).sort()).toEqual(g5.sort())
  })
  it('Klasse 6 hat alle 16 Themen aus Green Line 2, Unit wie im Themenverzeichnis', () => {
    const g6 = lib.grammar.filter((m) => m.grade === 6)
    expect(g6).toHaveLength(16)
    const topics = Object.entries(TOPICS as Record<string, TopicInfo>).filter(([k, t]) => k.startsWith('grammar.') && t.grade === 6).map(([k]) => k)
    expect(g6.map((m) => m.topic).sort()).toEqual(topics.sort())
    for (const m of g6) expect(m.unit, m.id).toBe((TOPICS as Record<string, TopicInfo>)[m.topic]!.unit)
    // Buchreihenfolge: Units steigen nie ab
    const units = [...g6].sort((a, b) => a.order - b.order).map((m) => m.unit!)
    expect(units).toEqual([...units].sort((a, b) => a - b))
  })
})
