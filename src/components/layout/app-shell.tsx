import { NavLink, Outlet } from 'react-router'
import { NAV } from '@/app/nav'
import { cn } from '@/lib/cn'
import { Logo } from './logo'

/**
 * Mobile: Inhalt + feste Leiste unten (Safe-Area beachtet).
 * Ab 1024px: Seitenleiste links mit Unterpunkten.
 */
export function AppShell() {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-card focus:p-3">
        Zum Inhalt springen
      </a>

      <aside className="hidden lg:flex lg:flex-col lg:gap-8 lg:sticky lg:top-0 lg:h-dvh border-r border-line bg-card px-5 py-6">
        <Logo />
        <nav aria-label="Hauptnavigation">
          <ul className="flex flex-col gap-1">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-touch items-center gap-3 rounded-control px-3 font-semibold transition-colors',
                      isActive ? 'bg-primary text-fg-on-inverse' : 'text-fg hover:bg-muted',
                    )
                  }
                >
                  <item.icon className="size-5" aria-hidden />
                  {item.label}
                </NavLink>
                {item.children && (
                  <ul className="ml-11 mt-1 flex flex-col">
                    {item.children.map((c) => (
                      <li key={c.to}>
                        <NavLink
                          to={c.to}
                          className={({ isActive }) =>
                            cn('flex min-h-10 items-center text-small', isActive ? 'font-semibold text-fg' : 'text-fg-muted hover:text-fg')
                          }
                        >
                          {c.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-auto text-caption text-fg-muted">Alle Daten bleiben auf diesem Gerät.</p>
      </aside>

      <main id="main" className="pb-[calc(var(--size-nav-bottom)+env(safe-area-inset-bottom)+24px)] lg:pb-12">
        <div className="mx-auto w-full max-w-content px-page-x pt-[calc(env(safe-area-inset-top)+20px)] lg:pt-10">
          <Outlet />
        </div>
      </main>

      <nav
        aria-label="Hauptnavigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 backdrop-blur pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto grid h-nav max-w-content grid-cols-5">
          {NAV.map((item) => (
            <li key={item.to} className="flex">
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-nav font-semibold tracking-tight transition-colors',
                    isActive ? 'text-fg' : 'text-fg-muted',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={cn('grid h-7 w-12 place-items-center rounded-pill transition-colors', isActive && 'bg-accent text-fg-on-accent')}>
                      <item.icon className="size-5" aria-hidden />
                    </span>
                    {item.label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
