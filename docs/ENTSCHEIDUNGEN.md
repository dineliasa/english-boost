# Entscheidungen

Kurze Protokolle wichtiger Entscheidungen (ADR = Architecture Decision Record).

## 001 Lokal statt Server
**Entscheidung:** Alle Daten im Browser (IndexedDB), App als statische Website.
**Grund:** Kostenlos, ohne Konto, offline, bester Datenschutz für ein Kind. Ein Gerät pro Kind.
**Folge:** Kein Sync zwischen Geräten. Elternbereich auf demselben Gerät. Backup per Datei.

## 002 Keine KI
**Entscheidung:** Keine KI-Anbindung im MVP.
**Grund:** Wunsch der Eltern: einfach, kostenlos, nachvollziehbar.
**Folge:** Freie Texte werden per Regelcheck geprüft (grobe Fehler) plus Musterlösung und Checkliste.
Eine echte Korrektur freier Texte ist ohne KI nicht möglich. Geführte Schreibaufgaben werden exakt geprüft.

## 003 Hash-Routing
**Entscheidung:** URLs wie `#/vokabeln`.
**Grund:** Läuft auf GitHub Pages und offline ohne Server-Weiterleitungen.

## 004 Inhalte an Green Line 2 ausgerichtet
**Entscheidung:** Themenreihenfolge nach Green Line 2 (Bundesausgabe ab 2014), Klasse 6.
**Bestätigt durch Schulmaterial:** Simple Past (inkl. Fragen, who/what ohne did), Past Progressive,
Steigerung von Adjektiven, Vergleich (than, as … as), Adverbien der Art und Weise.
**Nicht bestätigt (status provisional):** Grammatik der Units 4 und 5 (Present Perfect, Modalverben, if-Sätze).
**Nachtrag 01.12.2026:** Das Inhaltsverzeichnis von Green Line 2 bestätigt die Grammatik aller sechs Units. Klasse 5 wird als Wiederholung
mit eigener Klasse (`grade: 5`) geführt, Klasse 7 und 8 bleiben vorläufig.
**Urheberrecht:** Nur Themen und Regeln übernommen, keine Texte oder Beispielsätze.

## 005 Fünf Navigationspunkte
**Entscheidung:** Start, Vokabeln, Grammatik, Üben (Lesen & Hören, Schreiben), Fortschritt (Einstufung, Eltern).
**Grund:** Passt in die iPhone-Tab-Leiste, wirkt einfach.

## 006 Mehrere korrekte Formen
**Entscheidung:** Alle korrekten englischen Formen gelten als richtig; die Schulbuchform wird zusätzlich angezeigt.
**Grund:** Kein Bestrafen für korrektes Englisch, trotzdem Vorbereitung auf die Klassenarbeit.

## 007 Tippfehler zählen als falsch
**Entscheidung:** Ein Buchstabe daneben ergibt „Fast richtig“, zählt aber als Fehler.
**Grund:** In der Schule zählt Rechtschreibung. Feedback bleibt freundlich.

## 008 Kein CEFR-Niveau
**Entscheidung:** Einstufung in „Stufe 1–5“ pro Bereich, bezogen auf Inhalte Klasse 5–8. Keine A1/A2-Angabe.
**Grund:** Ohne validierten Test wäre ein GER-Niveau eine unbegründete Behauptung.

## 009 Empfehlungen nur aus bereits behandeltem Stoff
**Entscheidung:** Themen aus späteren Units (laut Profil) werden nicht empfohlen, sondern als „noch nicht im Unterricht“ markiert.
**Grund:** Ein Kind soll nicht für Stoff „Schwäche“ hören, den es noch gar nicht hatte.

## 010 Rückmeldung unten fest
**Entscheidung:** Nach „Antwort prüfen“ stehen Rückmeldung, Erklärung und „Weiter“ gemeinsam in der unteren Leiste.
**Grund:** Auf dem iPhone verschwand die Erklärung sonst unter dem Button.

## 011 Lösungsmuster in der Bibliothek
**Entscheidung:** Antworten dürfen Muster enthalten: `{TV|television}`, `{at |}home`. Sie werden beim Laden ausgeschrieben.
**Grund:** Alle korrekten Varianten lassen sich vollständig und lesbar hinterlegen. Der Content-Test prüft jede Variante.

## 012 Einstufungstest im Fokusmodus
**Entscheidung:** Während des Tests keine Navigation, nur „Pause“.
**Grund:** Weniger Ablenkung. Pause ist sicher, weil jede Antwort sofort gespeichert wird.

## 013 Vokabeln: Freitext nur Deutsch → Englisch
**Entscheidung:** Englisch → Deutsch wird nur per Auswahl abgefragt, freies Schreiben nur Deutsch → Englisch.
**Grund:** Deutsche Übersetzungen haben zu viele richtige Varianten. Eine faire automatische Prüfung ist nur auf Englisch möglich.

## 014 Tagesgrenze für neue Wörter
**Entscheidung:** Höchstens 15 neue Wörter pro Tag über „Lernen starten“. Wiederholungen sind unbegrenzt, Themen frei wählbar.
**Grund:** Zu viele neue Wörter auf einmal führen zu einem Berg an Wiederholungen in den Folgetagen.

## 015 Tippfehler bei Vokabeln
**Entscheidung:** Ein Tippfehler zählt als Fehler, schiebt das Wort aber nicht zurück in Box 1.
**Grund:** Die Bedeutung war bekannt. Rechtschreibung wird morgen erneut geprüft.

## 016 Klassen statt nur Units
**Entscheidung:** Themen und Grammatikmodule tragen eine Klasse (`grade` 5 bis 8) und optional eine Unit. Ohne Angabe gilt Klasse 6.
**Grund:** Die App soll bis Klasse 8 mitwachsen. Units allein sind nur innerhalb eines Schuljahres eindeutig.

## 017 Lernkontrolle ab 80 Prozent
**Entscheidung:** Die Lernkontrolle hat 8 Fragen ohne Rückmeldung zwischendurch. Ab 7 richtigen ist das Thema geschafft.
Am Ende gibt es die Auflösung und eine Auswertung nach Fehlerart.
**Grund:** Eine echte Kontrolle soll nicht beim Raten helfen. Die Fehlerart zeigt, was genau noch hakt.

## 018 Grammatikstatus aus den Versuchen
**Entscheidung:** Der Status eines Moduls wird nicht gespeichert, sondern jedes Mal aus `attempts` berechnet.
**Grund:** Wie beim Einstufungstest: Eine Quelle der Wahrheit, nachrechenbar, auch nach Änderungen an den Regeln.

## 019 Kein „Fast richtig“ in der Grammatik
**Entscheidung:** Die Tippfehler-Toleranz der Vokabeln gilt in der Grammatik nicht.
**Grund:** In der Grammatik ist der kleine Unterschied oft genau der Fehler (`play` statt `plays`).

## 020 Klasse 6 in 16 Modulen, if-Sätze Typ 2 dabei
**Entscheidung:** Ein Modul pro Thema aus dem Inhaltsverzeichnis von Green Line 2, Unit am Modul gespeichert. Unit 1 Simple Past, Fragen und Verneinung, Steigerung. Unit 2 Relativsätze, Contact clauses, Past Progressive mit Abgrenzung zum Simple Past. Unit 3 going to, some/any/every/no, Adverbien. Unit 4 Present Perfect, Present Perfect oder Simple Past. Unit 5 Question tags, Modalverben mit Ersatzformen. Unit 6 will-future, if Typ 1, if Typ 2. Bei if Typ 2 gilt were als Buchform, was wird akzeptiert.
**Grund:** Buchreihenfolge passt zum Unterricht. if Typ 2 ist im Buch freiwillig, Dionysos wollte es trotzdem (01.12.2026). Die Aufteilung auf Module ist eine Interpretation und beim Gegenlesen zu prüfen.

## 021 Breite Tabellen per Tastatur scrollbar
**Entscheidung:** Der seitliche Scrollbereich von Regeltabellen bekommt tabIndex 0, role region und einen Namen.
**Grund:** Vierspaltige Tabellen passen nicht aufs iPhone. Ohne Fokus ist der Bereich per Tastatur nicht erreichbar (axe: scrollable-region-focusable).

## 022 Klassenarbeits-Modus als Inhaltsdatei mit Tagesplan
**Entscheidung:** Jede Arbeit steht in `src/content/exams.ts` mit Datum, Bereichen und einem Plan pro Tag. Die Startseite zeigt die Prüfungskarte ab `showFromDays` Tagen vor der Arbeit bis `afterDays` (7) Tage danach. Danach gibt es nur noch „Was war schwer?“, keine Note. Ein Schritt gilt als erledigt, sobald die passende Einheit beendet ist, auch über „Beenden“. Die Probearbeit hat 30 eigene Aufgaben ohne Rückmeldung zwischendurch und eine Auswertung nach Bereich. Vokabeln lassen sich auf Units begrenzen (`?unit=1,2`), höchstens 10 neue Wörter pro Einheit.
**Grund:** So mit Dionysos besprochen (01.12.2026): Arbeit kommt über Claude als Lernpaket, Probearbeit 2 Tage vorher, nach der Arbeit keine Note. Fortschritt wird wie bei der Grammatik aus den Versuchen berechnet (ADR 018). Dass ein abgebrochener Vokabel-Schritt als erledigt gilt, ist eine Interpretation und kann noch geändert werden.

## 023 Entwurf und „Was war schwer?“ im localStorage
**Entscheidung:** Der Schreib-Entwurf, die Haken der Checkliste und die Antwort auf „Was war schwer?“ liegen im `localStorage`, nicht in Dexie. Erst „Fertig, Beispiel zeigen“ speichert den Text in der Tabelle `writing`.
**Grund:** Das sind kleine Zwischenstände ohne Auswertung. Ein Entwurf soll nach jedem Tippen sofort gesichert sein, ohne Schemaänderung der Datenbank. Wichtig fürs spätere Backup (Phase 9): Diese Werte müssen mit exportiert werden.

## 024 Üben zeigt vorerst die Klassenarbeit
**Entscheidung:** Solange eine Arbeit läuft, stehen unter „Üben“ Probearbeit, Schreibaufgabe und Vokabeln der Arbeit, dazu der Link zum Lernplan. Ohne Arbeit bleibt nur der Hinweis, dass Lesen und Hören noch kommen.
**Grund:** Dionysos (01.12.2026): „Üben ist nicht drin“. Der Reiter war bis Phase 7 leer, obwohl es mit Probearbeit und Schreibaufgabe schon echte Übungen gibt.

## 025 Lernpaket nach Mail der Lehrerin, Lesetexte zur Arbeit
**Entscheidung:** Die Arbeit am 04.12. folgt der Mail der Lehrerin (01.12.2026): Hören, Lesen, Schreiben, Grammatik mit Relativpronomen, Relativsätzen, Contact clauses und Past Progressive mit Simple Past. Steigerung fliegt aus Plan und Probearbeit (4 Aufgaben ersetzt durch 3 Contact clauses und 1 Past Progressive mit Simple Past). Neu sind zwei eigene Lesetexte mit je 8 Fragen unter `/arbeit/lesen/:id`, mit sofortiger Rückmeldung und Haken im Plan (Session-Art `reading`). Hören bleibt Phase 7, weil die Sprachausgabe auf dem iPhone ungetestet ist.
**Grund:** Die Mail nennt die Teile der Arbeit genau. Lesen lässt sich mit vorhandenen Bausteinen (ReadingText, ExercisePlayer) schnell und sicher bauen.
