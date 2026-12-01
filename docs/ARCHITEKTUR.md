# Architektur

## Überblick

```
Browser (iPhone/iPad/PC)
├─ App (React, statisch ausgeliefert)
│  ├─ Lerninhalte: statische JSON-Bibliothek (src/content/data), im Offline-Cache
│  ├─ Lernlogik: reine Funktionen (src/engine), deterministisch, getestet
│  └─ Lernstand: IndexedDB über Dexie (src/db), nur auf diesem Gerät
└─ Service Worker: speichert App und Inhalte für Offline-Nutzung
```

Kein Server, keine Datenbank im Netz, keine KI. Die Website wird nur ausgeliefert
(GitHub Pages), danach läuft alles im Gerät.

## Stack

| Teil | Wahl | Grund |
|---|---|---|
| Build | Vite | schnell, statischer Export ohne Server |
| UI | React, TypeScript, Tailwind, shadcn-Stil (Radix) | wie im Brief, ohne Next.js-Server |
| Routing | React Router, Hash-Routing (`#/vokabeln`) | läuft auf GitHub Pages und offline ohne Server-Regeln |
| Speicher | IndexedDB mit Dexie | großer, dauerhafter Browserspeicher, gut testbar |
| Validierung | Zod | Inhalte und Backups werden gegen Schemas geprüft |
| PWA | vite-plugin-pwa (Workbox) | Offline-Cache, Manifest, Installation |
| Tests | Vitest, fake-indexeddb, Playwright, axe-core | Logik, Datenbank, Oberfläche, Barrierefreiheit |

**Abweichung vom Brief:** Next.js, PostgreSQL, Prisma, Docker und OpenAI entfallen.
Grund: Entscheidung „kostenlos, ohne Konto, ohne KI, offline“ (siehe ENTSCHEIDUNGEN.md).

## Verzeichnisse

```
src/
├─ app/            Router, Navigation
├─ components/
│  ├─ ui/          Grundbausteine (Button, Card, Progress, Badge)
│  ├─ layout/      AppShell, Logo, PageHeader
│  └─ learning/    Lern-Bausteine (Lernlinie, später Fragekarte, Feedback …)
├─ content/        Schema + Aufgabenbibliothek (data/*.json)
├─ db/             Dexie-Datenbank
├─ engine/         Bewertung, Einstufung, Wiederholung, Empfehlung
├─ pages/          Seiten
└─ styles/         Tokens
tests/
├─ unit/           Logik, Kontraste
└─ content/        Qualitätsprüfung der Bibliothek
```

## Datenmodell

Brief-Entitäten und wo sie liegen:

| Entität | Umsetzung |
|---|---|
| StudentProfile | Tabelle `profile` (nur Anzeigename, Klasse, aktuelle Unit, Tagesziel) |
| ParentAccount | Tabelle `parent`: Eltern-PIN als PBKDF2-Hash |
| LearningSession | Tabelle `sessions` |
| ExerciseAttempt | Tabelle `attempts`, mit `engineVersion` |
| VocabularyProgress | Tabelle `vocabProgress` (Leitner-Box, Fälligkeit) |
| WritingSubmission | Tabelle `writing`, Originaltext unveränderlich |
| Placement-Ergebnis | Tabelle `placements` (Testergebnis mit Begründung pro Bereich) |
| Competency, Topic, Exercise, VocabularyItem, GrammarModule, ReadingText | statische Bibliothek `src/content` |
| LearningRecommendation, WeeklyProgress | **werden berechnet**, nicht gespeichert |
| Fehlermeldungen zu Aufgaben | Tabelle `reports` |
| Klassenarbeiten | statisch in `src/content/exams.ts`, Fortschritt wird aus `sessions`, `attempts` und `writing` berechnet |
| Schreib-Entwurf, „Was war schwer?“ | `localStorage`, siehe ADR 023 |

Abgeleitete Werte werden nicht doppelt gespeichert. Fortschritt, Mastery,
Empfehlung und Wochenübersicht entstehen jedes Mal neu aus `attempts` und `vocabProgress`.

## Bewertung (src/engine/answer.ts)

1. Normalisieren: Leerzeichen, Apostrophe (’ → '), Satzzeichen am Ende, Groß-/Kleinschreibung.
2. Kurz- und Langform gleichwertig: `didn't` = `did not`. Mehrdeutige Formen (`'s`, `'d`) bleiben unaufgelöst.
3. Jede hinterlegte Lösung zählt. Mehrere korrekte Formen (z. B. `cleverer` / `more clever`) werden alle hinterlegt, die Buchform wird angezeigt.
4. Ein Tippfehler bei Wörtern ab 4 Buchstaben: „Fast richtig“. Zählt als falsch, Feedback ist freundlicher.

Jeder Versuch speichert `engineVersion`. Wird die Logik geändert, bleibt nachvollziehbar, nach welcher Version bewertet wurde.

## Einstufungstest (src/engine/placement.ts)

- 5 Bereiche (Wortschatz, Grammatik, Satzbau, Lesen, Übersetzen) mit je 6 Fragen.
- Start bei Schwierigkeit 2. Richtig: eine Stufe schwerer. Falsch: eine Stufe leichter.
- Auswahl: erste noch nicht gestellte Aufgabe der Zielstufe in Bibliotheksreihenfolge. Kein Zufall.
- Stufe pro Bereich: höchste Stufe S mit mindestens 2 richtigen Aufgaben ab Schwierigkeit S. Sonst „Grundlagen“.
- Stärken: bester Bereich ab Stufe 3. Schwächen: schwächster Bereich, wenn er unter dem besten liegt oder höchstens Stufe 2 ist.
- Empfehlungen nennen konkrete Themen mit Fehlern. Themen aus späteren Units (laut Profil) werden nicht empfohlen,
  sondern als „noch nicht im Unterricht“ ausgewiesen.
- Der Teststand ergibt sich vollständig aus den gespeicherten Antworten: Unterbrechen und Fortsetzen ist jederzeit möglich,
  und das Ergebnis lässt sich jederzeit neu nachrechnen.
- Pool: 105 Aufgaben (mindestens 4 pro Bereich und Stufe, automatisch geprüft).

## Vokabeltrainer (src/engine/vocab.ts)

- 219 Wörter in 7 Themen, sortiert nach Green-Line-Units. Eigene Beispielsätze, britisches Englisch.
- Leitner-System mit 5 Boxen. Wiederholung nach 1, 2, 4, 8, 16 Tagen.
- Richtig: eine Box höher. Falsch: Box 1 und sofort wieder fällig. Tippfehler: Box bleibt, morgen wieder.
- Schwierige Wörter (ab 3 Versuchen mindestens 40 % falsch) kommen doppelt so oft.
- Abfrage wird schwerer, je sicherer ein Wort sitzt:
  Box 1 Englisch → Deutsch (Auswahl), Box 2 Deutsch → Englisch (Auswahl), ab Box 3 Deutsch → Englisch (selbst schreiben).
- Antworten ohne „to“ und Artikel sind richtig, britische und amerikanische Schreibweisen auch.
- Falsche Antwortmöglichkeiten kommen aus demselben Thema, nie mit gleicher Bedeutung (automatisch für alle Wörter geprüft).
- Eine Einheit: zuerst fällige Wörter (schwierige vorne), dann höchstens 5 neue. Höchstens 15 neue pro Tag,
  außer das Kind wählt ein Thema bewusst aus. Falsche Wörter kommen am Ende der Einheit noch einmal,
  nur die erste Antwort zählt für die Box.
- Aussprache über die Sprachausgabe des Geräts. Ohne englische Stimme wird kein Vorlese-Button gezeigt.

## Grammatik (src/engine/grammar.ts)

- Ein Modul pro Thema: Regel mit Tabelle und Beispielen, 12 Übungen, 8 Fragen in der Lernkontrolle. Keine Überschneidung.
- Jedes Modul hat eine Klasse (`grade` 5 bis 8) und, wenn bekannt, eine Unit. Was laut Profil noch nicht im Unterricht war,
  steht unter „Noch nicht im Unterricht“, bleibt aber offen.
- Üben: sofortige Rückmeldung mit Erklärung. Falsches kommt am Ende noch einmal, nur die erste Antwort zählt.
- Lernkontrolle: keine Rückmeldung zwischendurch, Auflösung am Ende, Auswertung nach Fehlerart. Ab 80 % (7 von 8) geschafft.
- Der Status (neu, angefangen, bereit für die Kontrolle, fast geschafft, geschafft) wird immer aus `attempts` berechnet.
- Kein „Fast richtig“ in der Grammatik: `play` statt `plays` ist ein Grammatikfehler, kein Tippfehler.
- Inhalte: `grammar.year5.json` (Module) und `exercises.grammar-5.json` (Aufgaben), alle selbst geschrieben.

## Lernzeit

Summe der Antwortzeiten, pro Antwort höchstens 2 Minuten. So zählt eine liegengelassene Frage nicht als Lernzeit.

## Datensicherheit und Backup

- Daten liegen nur auf dem Gerät. Die App fordert dauerhaften Speicher an (`navigator.storage.persist()`).
- Safari löscht Daten von Websites, die 7 Tage nicht benutzt wurden. Laut WebKit gilt das nicht
  für Apps auf dem Home-Bildschirm. Deshalb: immer über das Icon starten.
- Backup: Im Elternbereich lässt sich der Lernstand als Datei exportieren und wieder importieren (Phase 8).
- Keine echten Schülerdaten in Tests oder Demo-Daten.

## Phasen

| Phase | Inhalt | Status |
|---|---|---|
| 1 | Analyse, Architektur, Datenmodell, Designsystem | erledigt |
| 2 | Profil, Dashboard | erledigt |
| 3 | Einstufungstest mit Kompetenzprofil | erledigt |
| 4 | Vokabeln mit Leitner-System | erledigt |
| 5 | Grammatik-Module (40 für Klasse 5 bis 8) | in Arbeit: Klasse 5 (10 Module, 200 Aufgaben) und Klasse 6 (16 Module, 320 Aufgaben) fertig |
| 6 | Klassenarbeits-Modus | erledigt: Countdown, Tagesplan, Vokabeln nach Unit, Probearbeit (30 Aufgaben), Schreibaufgabe, „Was war schwer?“, Reiter Üben (ADR 024), Lesetexte zur Arbeit (ADR 025). Arbeit selbst eintragen folgt in Phase 9 |
| 7 | Lesen, Hören, Schreiben | offen |
| 8 | Lernlogik, Empfehlung, Fortschritt | offen |
| 9 | Elternbereich, PIN, Backup | offen |
| 10 | PWA-Feinschliff, letzte Tests | offen |
