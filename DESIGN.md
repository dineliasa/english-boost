# Designsystem English Boost

## Haltung

Ruhig, erwachsen, klar. Keine Spielzeugoptik, kein Maskottchen. Ein Lern-Werkzeug,
das ein 12-Jähriger gern benutzt, weil es ernst nimmt und nicht nervt.

**Leitidee: die Lernlinie.** Der Lernweg ist eine Bahnlinie mit Stationen
(passend zu London, Unit 3). Erledigte Stationen leuchten Lime, die aktuelle Station
ist markiert. Das Motiv steckt im App-Icon, in der Lernlinie und später im Fortschritt.

## Farben

| Rolle | Token | Wert |
|---|---|---|
| Seite | `--color-surface-page` | warmes Off-White |
| Text, Primär-Button | `--color-text-default`, `--color-action-primary` | Navy `#0E1A3A` |
| Akzent | `--color-surface-accent` | Lime `#C6F432` |
| Richtig / Fast / Falsch | `--color-feedback-*` | Grün / Bernstein / Rot, jeweils mit heller Fläche |

Regeln:
- **Lime ist nur Fläche**, immer mit Navy-Text. Nie Lime-Text auf Weiß (Kontrast zu niedrig).
- Rückmeldung nie nur über Farbe: immer mit Text („Richtig!“, „Fast!“, „Noch nicht ganz.“).
- Alle Kontraste werden in `tests/unit/contrast.test.ts` gegen WCAG AA geprüft.

## Tokens

Zwei Ebenen:
- `src/styles/primitives.css`: Rohwerte. Nur hier stehen Hex-Werte.
- `src/styles/semantic.css`: Bedeutung (z. B. `--color-text-muted`). Komponenten nutzen nur diese.
- `src/styles/index.css`: bildet die semantischen Tokens auf Tailwind-Klassen ab (`bg-card`, `text-fg-muted`, `text-lesson`).

Tailwinds Standardfarben sind abgeschaltet. So kann niemand versehentlich `bg-blue-500` benutzen.

## Typografie

Inter (lokal eingebunden, keine Google-Fonts-Anfrage). Englische Lerninhalte nutzen
`text-lesson` (24 px) und `lang="en"`, damit Screenreader und Vorlesefunktion englisch aussprechen.

## Bedienung

- Touch-Ziele mindestens 44 px (`min-h-touch`).
- Fokus immer sichtbar: Navy-Rahmen mit Lime-Innenring.
- Mobil: Leiste unten mit 5 Punkten. Desktop ab 1024 px: Seitenleiste.
- Bewegung wird bei „Bewegung reduzieren“ abgeschaltet.

## Ausnahmen

- Safe-Area-Abstände (`env(safe-area-inset-*)`) sind berechnete Werte, keine Tokens.
- Tab-Leiste nutzt 11 px Schrift (`text-nav`), wie die iOS-Tab-Leiste.
