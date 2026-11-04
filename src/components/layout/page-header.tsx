import type { ReactNode } from 'react'

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-section">
      {eyebrow && <p className="mb-2 text-small font-semibold text-fg-muted">{eyebrow}</p>}
      <h1 className="text-display">{title}</h1>
      {children && <div className="mt-3 text-fg-muted">{children}</div>}
    </header>
  )
}
