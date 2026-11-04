import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'

/** undefined = lädt noch, null = kein Profil angelegt */
export function useProfile() {
  return useLiveQuery(async () => (await db.profile.get('me')) ?? null, [])
}
