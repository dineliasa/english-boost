import { createHashRouter } from 'react-router'
import { AppShell } from '@/components/layout/app-shell'
import { DashboardPage } from '@/pages/dashboard'
import { DesignSystemPage } from '@/pages/design-system'
import { ExamPage } from '@/pages/exam/overview'
import { ExamProbePage } from '@/pages/exam/probe'
import { ExamWritingPage } from '@/pages/exam/writing'
import { PlacementIntroPage } from '@/pages/placement/intro'
import { PlacementResultPage } from '@/pages/placement/result'
import { PlacementRunPage } from '@/pages/placement/run'
import { Placeholder } from '@/pages/placeholder'
import { PracticePage } from '@/pages/practice/overview'
import { ExamReadingPage } from '@/pages/exam/reading'
import { ProfilePage } from '@/pages/profile'
import { WelcomePage } from '@/pages/welcome'
import { GrammarModulePage } from '@/pages/grammar/module'
import { GrammarOverviewPage } from '@/pages/grammar/overview'
import { GrammarSessionPage } from '@/pages/grammar/session'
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
      { path: 'arbeit/probe', element: <ExamProbePage /> },
      { path: 'arbeit/lesen/:id', element: <ExamReadingPage /> },
      { path: 'grammatik/:id/ueben', element: <GrammarSessionPage mode="practice" /> },
      { path: 'grammatik/:id/kontrolle', element: <GrammarSessionPage mode="check" /> },
      {
        element: <AppShell />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'profil', element: <ProfilePage /> },
          { path: 'arbeit', element: <ExamPage /> },
          { path: 'arbeit/schreiben', element: <ExamWritingPage /> },
          { path: 'vokabeln', element: <VocabularyOverviewPage /> },
          { path: 'vokabeln/thema/:topic', element: <VocabularyTopicPage /> },
          { path: 'grammatik', element: <GrammarOverviewPage /> },
          { path: 'grammatik/:id', element: <GrammarModulePage /> },
          { path: 'ueben', element: <PracticePage /> },
          { path: 'ueben/lesen', element: <Placeholder title="Lesen & Hören" phase={7} /> },
          { path: 'ueben/schreiben', element: <Placeholder title="Schreiben" phase={7} /> },
          { path: 'fortschritt', element: <Placeholder title="Fortschritt" phase={8} /> },
          { path: 'fortschritt/einstufung', element: <PlacementIntroPage /> },
          { path: 'einstufung/ergebnis/:id', element: <PlacementResultPage /> },
          { path: 'fortschritt/eltern', element: <Placeholder title="Elternbereich" phase={9} /> },
          { path: '*', element: <Placeholder title="Seite nicht gefunden" phase={2} /> },
        ],
      },
    ],
  },
])
