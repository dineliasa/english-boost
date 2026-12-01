# English Boost

Englisch lernen für Klasse 5 bis 8. Erst einmal für die 6. Klasse, passend zu **Green Line 2** (Klett).

- Läuft auf jedem iPhone, iPad und Computer im Browser. Installierbar über „Zum Home-Bildschirm“.
- Kein App Store, kein Konto, keine Werbung, kein Tracking, keine KI.
- Funktioniert nach dem ersten Öffnen auch offline.
- Alle Lerndaten bleiben auf dem Gerät.

> Stand: **Phase 6**. Einrichtung, Startseite, Einstufungstest, Vokabeltrainer und Grammatik funktionieren.
> Neu: Klassenarbeits-Modus. Die Startseite zeigt einen Countdown bis zur Arbeit, unter „Lernplan“ steht für jeden Tag, was dran ist. Unter „Üben“ stehen Probearbeit, Schreibaufgabe, zwei Lesetexte und Vokabeln zur Arbeit. Dazu eine Probearbeit mit 30 Aufgaben und Auswertung nach Bereich, eine Schreibaufgabe mit Beispieltext und nach der Arbeit die Frage „Was war schwer?“. Erste Arbeit: Unit 1 und 2, Freitag 04.12.2026.
> Grammatik Klasse 6 mit allen 16 Themen aus Green Line 2 in Buchreihenfolge, dazu die 10 Wiederholungsthemen aus Klasse 5. Jedes Thema: Regel, 12 Übungen, Lernkontrolle mit 8 Fragen.
> Klasse 6 bis 8, Lesen, Hören und Schreiben folgen in den nächsten Schritten.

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
| `npm test` | Alle automatischen Tests (Antwortprüfung, Lernlogik, Datenbank, Kontraste, Inhalte) |
| `npm run test:e2e` | Browser-Tests auf iPhone- und Desktop-Größe, inkl. Barrierefreiheit (axe) |
| `npm run check:content` | Prüft nur die Aufgabenbibliothek |
| `npm run build` | Inhalte prüfen, Typen prüfen, App bauen (Ordner `dist`) |
| `npm run preview` | Gebaute App lokal ansehen |

## Eigenes Hosting

Der Ordner `dist` ist eine rein statische Website. Er läuft auf jedem Webserver
(nginx, Apache, NAS, Netlify, Cloudflare Pages). Einzige Bedingung: **HTTPS**,
sonst funktionieren Offline-Modus und Installation nicht. Liegt die App nicht im
Hauptverzeichnis, vor dem Build `BASE_PATH=/unterordner/` setzen.

## Bildschirme

| Einrichtung | Start | Aufgabe | Ergebnis |
|---|---|---|---|
| ![](docs/screenshots/iphone-01-willkommen.png) | ![](docs/screenshots/iphone-21-start-mit-daten.png) | ![](docs/screenshots/iphone-11-feedback-order.png) | ![](docs/screenshots/iphone-20-ergebnis.png) |

| Vokabeln | Vokabel-Karte | Wortliste |
|---|---|---|
| ![](docs/screenshots/iphone-30-vokabeln.png) | ![](docs/screenshots/iphone-32-vokabel-feedback.png) | ![](docs/screenshots/iphone-33-vokabel-thema.png) |

| Klassenarbeit | Lernplan | Probearbeit | Schreiben |
|---|---|---|---|
| ![](docs/screenshots/iphone-50-start-klassenarbeit.png) | ![](docs/screenshots/iphone-51-arbeit-plan.png) | ![](docs/screenshots/iphone-52-probe-frage.png) | ![](docs/screenshots/iphone-54-schreiben.png) |

## Dokumentation

- [Architektur und Datenmodell](docs/ARCHITEKTUR.md)
- [Designsystem](DESIGN.md)
- [Entscheidungen](docs/ENTSCHEIDUNGEN.md)
- [Aufgabenbibliothek](src/content/README.md)

## Hinweis

Green Line ist eine Marke der Ernst Klett Verlag GmbH. English Boost ist ein privates Lernprojekt und hat keine Verbindung zu Klett. Aus dem Lehrwerk stammen nur Themen und Reihenfolge, alle Aufgaben und Beispielsätze sind selbst geschrieben.
