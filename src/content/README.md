# Aufgabenbibliothek

Alle Lerninhalte liegen als JSON in `data/`. Dateinamen bestimmen das Schema:

| Datei | Schema |
|---|---|
| `exercises.*.json` | Liste von `Exercise` |
| `vocabulary.*.json` | Liste von `VocabularyItem` |
| `grammar.*.json` | Liste von `GrammarModule` |
| `reading.*.json` | Liste von `ReadingText` |
| `writing.*.json` | Liste von `WritingTask` |

`npm run check:content` prüft Schema, eindeutige IDs, Querverweise und dass jede
Musterlösung die eigene Antwortprüfung besteht. Der Build bricht bei Fehlern ab.

Regeln: eigene Sätze, keine Texte aus Schulbüchern. Britisches Englisch.
Themen, die nicht durch Schulmaterial bestätigt sind, bekommen `"status": "provisional"`.
