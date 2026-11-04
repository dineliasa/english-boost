import { useEffect, useState } from 'react'

/**
 * Aussprache über die Sprachausgabe des Geräts (Web Speech API).
 * Auf iPhone/iPad sind englische Stimmen eingebaut und funktionieren meist auch offline.
 * Ist keine Sprachausgabe verfügbar, wird der Vorlese-Button gar nicht erst angezeigt.
 */
const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices()
  return voices.find((v) => v.lang === 'en-GB' && v.localService) ?? voices.find((v) => v.lang === 'en-GB') ?? voices.find((v) => v.lang.startsWith('en'))
}

export function speak(text: string, rate = 0.9) {
  if (!supported) return
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-GB'
  u.rate = rate
  const voice = pickVoice()
  if (voice) u.voice = voice
  synth.speak(u)
}

export function stopSpeaking() {
  if (supported) window.speechSynthesis.cancel()
}

/** true, sobald eine englische Stimme gefunden wurde */
export function useTtsAvailable(): boolean {
  const [ok, setOk] = useState(() => supported && !!pickVoice())
  useEffect(() => {
    if (!supported || ok) return
    const update = () => setOk(!!pickVoice())
    window.speechSynthesis.addEventListener('voiceschanged', update)
    update()
    return () => window.speechSynthesis.removeEventListener('voiceschanged', update)
  }, [ok])
  return ok
}
