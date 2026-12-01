import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { PageHeader } from '@/components/layout/page-header'
import { ProfileFields, type ProfileDraft } from '@/components/profile-fields'
import { Button } from '@/components/ui/button'
import { saveProfile } from '@/db/repo'
import { useProfile } from '@/lib/hooks'

export function ProfilePage() {
  const profile = useProfile()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<ProfileDraft | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (profile && !draft) setDraft({ displayName: profile.displayName, grade: profile.grade, currentUnit: profile.currentUnit, dailyGoalMinutes: profile.dailyGoalMinutes })
  }, [profile, draft])

  if (!draft || !profile) return null

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!draft!.displayName.trim()) return setError('Bitte gib einen Namen ein.')
    await saveProfile({ ...draft!, goals: profile!.goals })
    navigate('/')
  }

  return (
    <>
      <PageHeader title="Profil" />
      <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
        <ProfileFields value={draft} onChange={(d) => { setDraft(d); setError('') }} error={error} />
        <div className="flex gap-3">
          <Button type="submit" size="lg">Speichern</Button>
          <Button size="lg" variant="ghost" onClick={() => navigate(-1)}>Abbrechen</Button>
        </div>
      </form>
      <p className="mt-10 text-caption text-fg-muted">
        Green Line ist eine Marke der Ernst Klett Verlag GmbH. English Boost ist ein privates Lernprojekt und hat keine Verbindung zu Klett.
      </p>
    </>
  )
}
