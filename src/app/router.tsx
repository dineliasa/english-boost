import { createHashRouter } from 'react-router'
import { AppShell } from '@/components/layout/app-shell'
import { DesignSystemPage } from '@/pages/design-system'
import { Placeholder } from '@/pages/placeholder'

/**
 * Hash-Routing (#/vokabeln): funktioniert auf GitHub Pages und offline ohne Server-Konfiguration.
 */
export const router = createHashRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Placeholder title="Start" phase={2} /> },
      { path: 'vokabeln', element: <Placeholder title="Vokabeln" phase={4} /> },
      { path: 'grammatik', element: <Placeholder title="Grammatik" phase={5} /> },
      { path: 'ueben', element: <Placeholder title="Üben" phase={6} /> },
      { path: 'ueben/lesen', element: <Placeholder title="Lesen & Hören" phase={6} /> },
      { path: 'ueben/schreiben', element: <Placeholder title="Schreiben" phase={6} /> },
      { path: 'fortschritt', element: <Placeholder title="Fortschritt" phase={7} /> },
      { path: 'fortschritt/einstufung', element: <Placeholder title="Einstufungstest" phase={3} /> },
      { path: 'fortschritt/eltern', element: <Placeholder title="Elternbereich" phase={8} /> },
      { path: 'design', element: <DesignSystemPage /> },
      { path: '*', element: <Placeholder title="Seite nicht gefunden" phase={2} /> },
    ],
  },
])
