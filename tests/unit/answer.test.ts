import { describe, expect, it } from 'vitest'
import { canonical, checkOrder, checkText, levenshtein, normalize } from '@/engine/answer'

describe('normalize', () => {
  it('vereinheitlicht Leerzeichen, Apostrophe und Satzzeichen am Ende', () => {
    expect(normalize('  I   don’t  know. ')).toBe("i don't know")
    expect(normalize('Where were you?')).toBe('where were you')
  })
})

describe('canonical: Kurz- und Langformen', () => {
  it.each([
    ["didn't", 'did not'],
    ["won't", 'will not'],
    ["can't", 'cannot'],
    ['can not', 'cannot'],
    ["I'm", 'i am'],
    ["they're", 'they are'],
    ["we've", 'we have'],
    ["she'll", 'she will'],
  ])('%s = %s', (a, b) => expect(canonical(a)).toBe(canonical(b)))

  it("löst mehrdeutige Formen ('s, 'd) NICHT auf", () => {
    expect(canonical("he's")).toBe("he's")
    expect(canonical("she'd")).toBe("she'd")
  })
})

describe('checkText', () => {
  it('akzeptiert Kurz- und Langform gleichermaßen', () => {
    expect(checkText('He did not take any money', ["He didn't take any money."]).verdict).toBe('correct')
    expect(checkText("He didn’t take any money", ['He did not take any money']).verdict).toBe('correct')
  })
  it('ignoriert Groß-/Kleinschreibung standardmäßig', () => {
    expect(checkText('WENT', ['went']).verdict).toBe('correct')
  })
  it('beachtet Groß-/Kleinschreibung, wenn verlangt', () => {
    expect(checkText('i', ['I'], { caseSensitive: true }).verdict).toBe('wrong')
  })
  it('erkennt einen einzelnen Tippfehler als "fast richtig"', () => {
    const r = checkText('planed', ['planned'])
    expect(r.verdict).toBe('almost')
    expect(r.closest).toBe('planned')
  })
  it('wertet Tippfehler bei sehr kurzen Wörtern als falsch', () => {
    expect(checkText('wos', ['was']).verdict).toBe('wrong')
  })
  it('wertet falsche Grammatik als falsch', () => {
    expect(checkText('Did he took the bike', ['Did he take the bike']).verdict).toBe('wrong')
  })
  it('wertet leere Eingabe als falsch', () => {
    expect(checkText('   ', ['went']).verdict).toBe('wrong')
  })
  it('akzeptiert jede der hinterlegten Lösungen', () => {
    expect(checkText('more clever', ['cleverer', 'more clever']).verdict).toBe('correct')
  })
})

describe('checkOrder', () => {
  it('erkennt die richtige Reihenfolge und Alternativen', () => {
    expect(checkOrder(['Yesterday', 'I', 'played', 'football'], ['I', 'played', 'football', 'yesterday'], ['Yesterday I played football'])).toBe('correct')
    expect(checkOrder(['I', 'football', 'played'], ['I', 'played', 'football'])).toBe('wrong')
  })
})

describe('levenshtein', () => {
  it('rechnet korrekt', () => {
    expect(levenshtein('kitten', 'sitting')).toBe(3)
    expect(levenshtein('', 'abc')).toBe(3)
  })
})
