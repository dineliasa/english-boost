import { BarChart3, BookOpen, Home, Languages, PencilLine, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Unterpunkte, auf dem Desktop in der Seitenleiste sichtbar */
  children?: { to: string; label: string }[]
}

/**
 * Hauptnavigation: 5 Punkte, passt in die mobile Leiste unten.
 * Einstufungstest wird vom Start aus aufgerufen; Elternbereich liegt unter Fortschritt.
 */
export const NAV: NavItem[] = [
  { to: '/', label: 'Start', icon: Home },
  { to: '/vokabeln', label: 'Vokabeln', icon: Languages },
  { to: '/grammatik', label: 'Grammatik', icon: BookOpen },
  {
    to: '/ueben',
    label: 'Üben',
    icon: PencilLine,
    children: [
      { to: '/ueben/lesen', label: 'Lesen & Hören' },
      { to: '/ueben/schreiben', label: 'Schreiben' },
    ],
  },
  {
    to: '/fortschritt',
    label: 'Fortschritt',
    icon: BarChart3,
    children: [
      { to: '/fortschritt/einstufung', label: 'Einstufungstest' },
      { to: '/fortschritt/eltern', label: 'Elternbereich' },
    ],
  },
]
