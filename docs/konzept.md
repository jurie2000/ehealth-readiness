# Konzept

## Ziel

Berater prüfen im Erstgespräch in einem festen Ablauf, ob ein Umstieg starten kann. Das Ergebnis ist ein Urteil, das Entscheider ohne Vorwissen verstehen, und ein Plan, den das Projektteam abarbeiten kann.

## Entscheidungen

- **Nur Browser.** Kundendaten verlassen das Gerät nicht. Ein Backend wäre erst für gemeinsames Arbeiten nötig.
- **Regeln als Daten.** Fragen, Bewertung und Maßnahmen liegen in YAML. Der Code kennt kein Fachthema.
- **Zwei Tore.** Projektstart und Go-Live bekommen getrennte Urteile, weil viele Lücken erst zum Go-Live geschlossen sein müssen. Was den Start blockiert, blockiert auch den Go-Live.
- **Kein Punktwert.** Ein Prozentwert würde einen einzelnen Blocker verdecken.
- **Ungeklärt ist nicht grün.** Kann eine offene Frage ein Blocker sein, lautet das Urteil „Klärung nötig“.
- **SpecRagify nur beim Pflegen des Katalogs.** Die Anwendung selbst ruft keinen Server auf.

## Aufbau

| Ordner          | Aufgabe                                                      |
| --------------- | ------------------------------------------------------------ |
| `katalog/`      | Module mit Fragen, Regeln, Maßnahmen und Quellen             |
| `src/katalog/`  | Schema und Prüfung beim Build                                |
| `src/engine/`   | Bewertung als reine Funktion: Modul, Antworten, Datum hinein |
| `src/report/`   | Markdown-Report                                              |
| `src/zustand/`  | Speicherung im Browser, Dateien lesen und schreiben          |
| `src/ansichten` | Profil, Fragen, Ergebnis, Report                             |
| `scripts/`      | Prüfung der Belege gegen SpecRagify                          |
| `beispiele/`    | Drei erfundene Kunden, auch als Testfälle                    |

## Rechenweg

Der späteste Beginn einer Maßnahme ist der Termin des Tors minus Vorlauf in Kalendertagen. Liegt er vor dem Prüfdatum, gilt der Termin als gefährdet. Der Plan ist sortiert nach Tor, Status und spätestem Beginn.

## Nächste Schritte

1. Modul für TI 2.0 mit PoPP und VSDM 2.0
2. Netzpläne aus dem [TI Visualizer](https://github.com/jurie2000/ti-visualizer) einlesen, um Profilfelder vorzubelegen
3. Module für FHIR-Schnittstellen und für KI und RAG im regulierten Umfeld
