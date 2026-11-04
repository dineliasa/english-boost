import { ArrowRight, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { LogoMark } from '@/components/layout/logo'
import { Button } from '@/components/ui/button'
import { ProfileFields, type ProfileDraft } from '@/components/profile-fields'
import { saveProfile } from '@/db/repo'
import { useProfile } from '@/lib/hooks'

export function WelcomePage() {
  const profile = useProfile()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<ProfileDraft>({ displayName: '', grade: 6, currentUnit: 1, dailyGoalMinutes: 15 })
  const [error, setError] = useState('')

  if (profile) return <Navigate to="/" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!draft.displayName.trim()) {
      setError('Bitte gib einen Namen ein. Ein Spitzname reicht.')
      return
    }
    await saveProfile({ ...draft, goals: [] })
    navigate('/', { replace: true })
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-content flex-col px-page-x pb-10 pt-[calc(env(safe-area-inset-top)+32px)]">
      <LogoMark className="size-14" />
      <h1 className="mt-6 text-display">Willkommen bei English Boost</h1>
      <p className="mt-3 text-fg-muted">Kurz einrichten, dann geht’s los. Dauert eine Minute.</p>

      <form onSubmit={submit} className="mt-8 flex flex-col gap-6" noValidate>
        <ProfileFields value={draft} onChange={(d) => { setDraft(d); setError('') }} error={error} />

        <div className="flex gap-3 rounded-card bg-brand-subtle p-4 text-small">
          <ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>Alles bleibt auf diesem Gerät. Kein Konto, keine Werbung, nichts wird ins Internet geschickt.</p>
        </div>

        <Button type="submit" size="lg" variant="accent" block>
          Los geht’s <ArrowRight aria-hidden />
        </Button>
      </form>
    </main>
  )
}
