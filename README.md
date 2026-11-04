# English Boost

Englisch lernen für Klasse 5 bis 8. Erst einmal für die 6. Klasse, passend zu **Green Line 2** (Klett).

- Läuft auf jedem iPhone, iPad und Computer im Browser. Installierbar über „Zum Home-Bildschirm“.
- Kein App Store, kein Konto, keine Werbung, kein Tracking, keine KI.
- Funktioniert nach dem ersten Öffnen auch offline.
- Alle Lerndaten bleiben auf dem Gerät.

> Stand: **Phase 1** (Grundgerüst, Designsystem, Datenmodell). Die Lernbereiche folgen in den nächsten Phasen.

## Auf dem iPhone installieren

1. Link in **Safari** öffnen (die Adresse steht unten unter „Veröffentlichen“).
2. Unten auf das **Teilen**-Symbol tippen (Quadrat mit Pfeil nach oben).
3. **„Zum Home-Bildschirm“** wählen, dann „Hinzufügen“.
4. Ab jetzt die App immer über das Icon öffnen. Nur so bleiben die Daten zuverlässig gespeichert.

## Veröffentlichen (einmalig, kostenlos über GitHub Pages)

1. Auf GitHub das Repo `english-boost` öffnen.
2. **Settings** → links **Pages**.
3. Bei „Build and deployment“ → **Source: GitHub Actions** wählen.
4. Fertig. Nach jeder Änderung auf `main` baut GitHub die App neu (Reiter **Actions** zeigt den Stand).
5. Adresse: `https://<github-name>.github.io/english-boost/`

## Lokal entwickeln

Voraussetzung: Node.js 22 oder neuer.

```bash
npm install
```

```bash
npm run dev
```

Dann im Browser `http://localhost:5173` öffnen. Die Designsystem-Übersicht liegt unter `#/design`.

| Befehl | Was er macht |
|---|---|
| `npm test` | Alle automatischen Tests (Antwortprüfung, Kontraste, Inhalte) |
| `npm run check:content` | Prüft nur die Aufgabenbibliothek |
| `npm run build` | Inhalte prüfen, Typen prüfen, App bauen (Ordner `dist`) |
| `npm run preview` | Gebaute App lokal ansehen |

## Eigenes Hosting

Der Ordner `dist` ist eine rein statische Website. Er läuft auf jedem Webserver
(nginx, Apache, NAS, Netlify, Cloudflare Pages). Einzige Bedingung: **HTTPS**,
sonst funktionieren Offline-Modus und Installation nicht. Liegt die App nicht im
Hauptverzeichnis, vor dem Build `BASE_PATH=/unterordner/` setzen.

## Dokumentation

- [Architektur und Datenmodell](docs/ARCHITEKTUR.md)
- [Designsystem](DESIGN.md)
- [Entscheidungen](docs/ENTSCHEIDUNGEN.md)
- [Aufgabenbibliothek](src/content/README.md)
