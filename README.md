# eHealth Readiness-Check

Prüft vor Projektstart, ob eine Praxis, ein MVZ oder eine Klinik für einen IT-Umstieg bereit ist, und macht aus jeder Lücke eine Maßnahme mit Verantwortlichen und spätestem Beginn.

Sieben Module gibt es, alle mit Fragen aus vier Bereichen:

| Modul                                    | Fragen |
| ---------------------------------------- | -----: |
| Umstieg auf das TI-Gateway               |     34 |
| Umstieg auf TI 2.0 mit PoPP und VSDM 2.0 |     30 |
| FHIR-Schnittstellen und ISiK Stufe 5     |     35 |
| IT-Sicherheit mit NIS-2 und § 390 SGB V  |     30 |
| KI und RAG im Gesundheitswesen           |     28 |
| ePA und elektronischer Medikationsplan   |     22 |
| PVS-Wechsel und Cloud-PVS                |     26 |

VSDM 2.0 wird seit September 2026 pilotiert, ein Termin für den bundesweiten Umstieg steht noch nicht fest. ISiK Stufe 5 ist für Krankenhausinformationssysteme ab dem 31.05.2027 verbindlich. Schweregrade und Vorläufe sind Einschätzungen und ersetzen keine fachliche oder rechtliche Prüfung.

**Direkt ausprobieren:** <https://jurie2000.github.io/ehealth-readiness/>

## So läuft eine Prüfung ab

1. **Profil:** Einrichtung, heutiger TI-Zugang, PVS und Termine. Das Profil bestimmt, welche Fragen erscheinen.
2. **Fragen:** gemeinsam mit dem Kunden beantworten. „Weiß nicht“ ist erlaubt und wird zur Klärungsaufgabe.
3. **Ergebnis:** getrenntes Urteil für Projektstart und Go-Live, Ampel je Bereich und Zeitplan der Maßnahmen.
4. **Report:** als PDF drucken oder als Markdown speichern.

| Status    | Bedeutung                                              |
| --------- | ------------------------------------------------------ |
| Rot       | Blockiert den Projektstart oder den Go-Live            |
| Gelb      | Umstieg möglich, aber mit Risiko                       |
| Grün      | Erfüllt                                                |
| Ungeklärt | Keine Antwort oder „Weiß nicht“. Zählt nie als erfüllt |

## Starten

Voraussetzung sind Node.js 22 und pnpm.

```bash
pnpm install
pnpm dev
```

Danach öffnet <http://localhost:5173> die Anwendung. `pnpm build` erzeugt statische Dateien in `dist/`, die jeder Webserver ausliefern kann.

## Netzplan aus dem TI Visualizer

Im Profil liest „Netzplan einlesen“ eine `.tiv.json` aus dem [TI Visualizer](https://github.com/jurie2000/ti-visualizer) und füllt leere Felder aus, etwa TI-Zugang, Standorte und Kartenterminals. Was der Plan nicht eindeutig sagt, bleibt offen. Eigene Angaben bleiben stehen, und der Plan wird nicht gespeichert.

Im Ergebnis des Moduls TI-Gateway macht „Ist-Plan wählen“ aus demselben Plan einen Soll-Plan, in dem ein TI-Gateway den Konnektor ersetzt. Umgebaut wird nur der Regelfall mit einem Konnektor am Internet-Router.

## Datenschutz

Es gibt kein Backend und kein Tracking. Antworten liegen nur im Browser (IndexedDB) und in Dateien, die du selbst speicherst. Gib keine Patientendaten, Passwörter oder PINs ein.

## Fragen ändern oder ein Modul ergänzen

Fragen, Regeln und Maßnahmen stehen als YAML in `katalog/<modul>/`. Ein neuer Ordner mit einer `modul.yaml` und weiteren YAML-Dateien voller Fragen ergibt ein neues Modul, ohne Änderung am Code. Das Schema in `src/katalog/schema.ts` weist fehlerhafte Einträge beim Build mit einer Meldung ab.

```yaml
- id: S1
  frage: "Haben alle Standorte eine gültige, freigeschaltete SMC-B der Generation 2.1?"
  antworten: [ja, teilweise, nein, weiss_nicht]
  bewertung:
    - { antwort: ja, status: gruen }
    - { antwort: teilweise, status: rot, tor: go_live }
    - { antwort: nein, status: rot, tor: go_live }
  massnahme:
    text: "SMC-B G2.1 beim Kartenanbieter bestellen und nach Erhalt freischalten"
    verantwortlich: kunde
    vorlauf_tage: 30
  quellen:
    - { typ: afo, id: A_23243, dokument: gemF_TI-Gateway, version: 1.8.0 }
  geprueft_am: 2026-12-30
```

## Belege mit SpecRagify prüfen

`pnpm check:belege` vergleicht jede gematik-Anforderung im Katalog über den MCP-Server [SpecRagify](https://github.com/jurie2000/specragify) mit dem dort geladenen Stand. Das Skript meldet neue Revisionen, neue Dokumentversionen und entfallene Anforderungen. Es sendet nur Anforderungs-IDs, nie Kundendaten.

```bash
# Startet SpecRagify als Docker-Container
pnpm check:belege

# Nutzt einen laufenden Server
SPECRAGIFY_URL=http://localhost:8080/mcp pnpm check:belege
```

Verlangt der Server ein Token, kommt es in `SPECRAGIFY_TOKEN`.

## Tests

```bash
pnpm test                                # Regeln, Katalog, Report, Oberfläche
pnpm exec playwright install chromium    # einmalig
pnpm e2e                                 # Ablauf und Barrierefreiheit im Browser
```

## Grenzen

- Die Vorläufe im Katalog sind Schätzwerte und müssen aus echten Projekten nachgeschärft werden.
- Der Katalog ist fachlich und rechtlich noch nicht abgenommen. Das Ergebnis ersetzt keine Rechtsberatung und keine Prüfung durch den Anbieter.
- Dies ist kein Angebot der gematik. Der Katalog enthält nur Verweise auf deren Spezifikationen, keinen Originaltext.

Mehr zum Aufbau steht in [docs/konzept.md](docs/konzept.md). Der Code steht unter der [MIT-Lizenz](LICENSE).
