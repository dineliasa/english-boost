import { Navigate, Outlet } from 'react-router'
import { useProfile } from '@/lib/hooks'

/** Ohne Profil geht es zuerst zur Einrichtung. */
export function RequireProfile() {
  const profile = useProfile()
  if (profile === undefined) return null
  if (profile === null) return <Navigate to="/willkommen" replace />
  return <Outlet />
}
