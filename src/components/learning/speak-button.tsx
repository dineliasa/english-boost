import { Volume2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { speak, useTtsAvailable } from '@/lib/tts'

/** Vorlesen. Erscheint nur, wenn das Gerät eine englische Stimme hat. */
export function SpeakButton({ text, label = 'Vorlesen' }: { text: string; label?: string }) {
  const available = useTtsAvailable()
  if (!available) return null
  return (
    <Button size="icon" variant="secondary" aria-label={`${label}: ${text}`} onClick={() => speak(text)}>
      <Volume2 aria-hidden />
    </Button>
  )
}
