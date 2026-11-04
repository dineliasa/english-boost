import { createHashRouter } from 'react-router'
import { AppShell } from '@/components/layout/app-shell'
import { DashboardPage } from '@/pages/dashboard'
import { DesignSystemPage } from '@/pages/design-system'
import { PlacementIntroPage } from '@/pages/placement/intro'
import { PlacementResultPage } from '@/pages/placement/result'
import { PlacementRunPage } from '@/pages/placement/run'
import { Placeholder } from '@/pages/placeholder'
import { ProfilePage } from '@/pages/profile'
import { WelcomePage } from '@/pages/welcome'
import { VocabularyOverviewPage } from '@/pages/vocabulary/overview'
import { VocabularySessionPage } from '@/pages/vocabulary/session'
import { VocabularyTopicPage } from '@/pages/vocabulary/topic'
import { RequireProfile } from './require-profile'

/**
 * Hash-Routing (#/vokabeln): funktioniert auf GitHub Pages und offline ohne Server-Konfiguration.
 */
export const router = createHashRouter([
  { path: 'willkommen', element: <WelcomePage /> },
  { path: 'design', element: <AppShell />, children: [{ index: true, element: <DesignSystemPage /> }] },
  {
    element: <RequireProfile />,
    children: [
      // Fokusmodus ohne Navigation
      { path: 'einstufung/test', element: <PlacementRunPage /> },
      { path: 'vokabeln/lernen', element: <VocabularySessionPage /> },
      {
        element: <AppShell />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'profil', element: <ProfilePage /> },
          { path: 'vokabeln', element: <VocabularyOverviewPage /> },
          { path: 'vokabeln/thema/:topic', element: <VocabularyTopicPage /> },
          { path: 'grammatik', element: <Placeholder title="Grammatik" phase={5} /> },
          { path: 'ueben', element: <Placeholder title="Üben" phase={6} /> },
          { path: 'ueben/lesen', element: <Placeholder title="Lesen & Hören" phase={6} /> },
          { path: 'ueben/schreiben', element: <Placeholder title="Schreiben" phase={6} /> },
          { path: 'fortschritt', element: <Placeholder title="Fortschritt" phase={7} /> },
          { path: 'fortschritt/einstufung', element: <PlacementIntroPage /> },
          { path: 'einstufung/ergebnis/:id', element: <PlacementResultPage /> },
          { path: 'fortschritt/eltern', element: <Placeholder title="Elternbereich" phase={8} /> },
          { path: '*', element: <Placeholder title="Seite nicht gefunden" phase={2} /> },
        ],
      },
    ],
  },
])
