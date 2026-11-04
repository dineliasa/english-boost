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
**Bestätigt durch Material der Familie:** Simple Past (inkl. Fragen, who/what ohne did), Past Progressive,
Steigerung von Adjektiven, Vergleich (than, as … as), Adverbien der Art und Weise.
**Nicht bestätigt (status provisional):** Grammatik der Units 4 und 5 (Present Perfect, Modalverben, if-Sätze).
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
