<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/bilder/kopf-dunkel.svg">
    <img src="docs/bilder/kopf-hell.svg" alt="eHealth Readiness-Check" width="100%">
  </picture>
</h1>

**Der eHealth Readiness-Check zeigt vor Projektstart, ob eine Praxis, ein MVZ oder eine Klinik für einen IT-Umstieg bereit ist.** Er macht Lücken schon im Erstgespräch sichtbar statt erst kurz vor dem Go-Live und leitet aus jeder eine Maßnahme mit Verantwortlichen und spätestem Beginn ab.

<h3 align="center"><a href="https://jurie2000.github.io/ehealth-readiness/">App im Browser öffnen</a></h3>

<p align="center">Ohne Anmeldung, alle Antworten bleiben im Browser</p>

<p align="center">
  <a href="https://github.com/jurie2000/ehealth-readiness/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/jurie2000/ehealth-readiness/ci.yml?branch=main&style=flat&label=Build&labelColor=2e211a" alt="Build-Status"></a>
  <a href="#module"><img src="https://img.shields.io/badge/Module-7-7b2d5b?style=flat&labelColor=2e211a" alt="7 Module"></a>
  <a href="#module"><img src="https://img.shields.io/badge/Fragen-205-7b2d5b?style=flat&labelColor=2e211a" alt="205 Fragen"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Lizenz-MIT-7b2d5b?style=flat&labelColor=2e211a" alt="Lizenz: MIT"></a>
</p>

<p align="center"><img src="docs/bilder/pruefung.gif" alt="Eine Antwort wird auf „Nein“ geändert: Der Go-Live wechselt sofort auf „Nicht startklar“, Ergebnis und Report zeigen die passende Maßnahme" width="100%"></p>

<p align="center">
  <a href="#funktionen">Funktionen</a> ·
  <a href="#module">Module</a> ·
  <a href="#so-läuft-eine-prüfung-ab">Ablauf</a> ·
  <a href="#architektur">Architektur</a> ·
  <a href="#entwicklung">Entwicklung</a> ·
  <a href="#grenzen">Grenzen</a>
</p>

## Funktionen

- **Klares Urteil:** Projektstart und Go-Live werden getrennt bewertet. Ein einzelner Blocker bleibt sichtbar und verschwindet nicht in einem Prozentwert.
- **Plan statt Mängelliste:** Jede Lücke wird zur Maßnahme mit Verantwortlichen, Vorlauf und spätestem Beginn.
- **Ehrlich bei Lücken im Wissen:** „Weiß nicht“ ist erlaubt, wird zur Klärungsaufgabe und zählt nie als erfüllt.
- **Fertiger Report:** Das Ergebnis lässt sich als PDF drucken oder als Markdown speichern.
- **Verbunden mit dem TI Visualizer:** Ein Netzplan füllt das Profil vor. Für das TI-Gateway entsteht daraus ein Soll-Plan.

<table>
  <tr>
    <td width="50%"><img src="docs/bilder/ergebnis.png" alt="Ergebnis für ein MVZ: Der Projektstart ist möglich, der Go-Live noch blockiert, darunter der Zeitplan der Maßnahmen"><br><b>Ergebnis:</b> Urteil, Ampel je Bereich und Zeitplan</td>
    <td width="50%"><img src="docs/bilder/report.png" alt="Report für ein MVZ mit Urteil und Bewertung je Bereich"><br><b>Report:</b> zum Drucken und Weitergeben</td>
  </tr>
</table>

## Module

| Modul                                    | Fragen |
| ---------------------------------------- | -----: |
| Umstieg auf das TI-Gateway               |     34 |
| Umstieg auf TI 2.0 mit PoPP und VSDM 2.0 |     30 |
| FHIR-Schnittstellen und ISiK Stufe 5     |     35 |
| IT-Sicherheit mit NIS-2 und § 390 SGB V  |     30 |
| KI und RAG im Gesundheitswesen           |     28 |
| ePA und elektronischer Medikationsplan   |     22 |
| PVS-Wechsel und Cloud-PVS                |     26 |

VSDM 2.0 wird seit September 2026 pilotiert, ein Termin für den bundesweiten Umstieg steht noch nicht fest. ISiK Stufe 5 ist für Krankenhausinformationssysteme ab dem 31.05.2027 verbindlich.

## So läuft eine Prüfung ab

1. **Profil:** Einrichtung, heutiger TI-Zugang, PVS und Termine angeben. Das Profil bestimmt, welche Fragen erscheinen.
2. **Fragen:** Gemeinsam mit dem Kunden beantworten, aufgeteilt in Technik, Sicherheit, Prozesse und Organisation.
3. **Ergebnis:** Urteil, Ampel je Bereich und Zeitplan der Maßnahmen ansehen.
4. **Report:** Als PDF drucken oder als Markdown speichern.

| Status    | Bedeutung                                   |
| --------- | ------------------------------------------- |
| Rot       | Blockiert den Projektstart oder den Go-Live |
| Gelb      | Umstieg möglich, aber mit Risiko            |
| Grün      | Erfüllt                                     |
| Ungeklärt | Keine Antwort oder „Weiß nicht“             |

Zum Ausprobieren öffnet „Beispiel ansehen“ auf der Startseite ein erfundenes MVZ.

<details>
<summary><b>Netzplan aus dem TI Visualizer nutzen</b></summary>

Im Profil liest „Netzplan einlesen“ eine `.tiv.json` aus dem [TI Visualizer](https://github.com/jurie2000/ti-visualizer) und füllt leere Felder aus, etwa TI-Zugang, Standorte und Kartenterminals. Was der Plan nicht eindeutig sagt, bleibt offen. Eigene Angaben bleiben stehen, und der Plan wird nicht gespeichert.

Im Ergebnis des Moduls TI-Gateway macht „Ist-Plan wählen“ aus demselben Plan einen Soll-Plan, in dem ein TI-Gateway den Konnektor ersetzt. Umgebaut wird nur der Regelfall mit einem Konnektor am Internet-Router.

</details>

## Architektur

```mermaid
flowchart LR
    yaml[("Katalog<br/>YAML je Modul")] -->|"geprüft beim Build<br/>mit Zod"| engine["Bewertung<br/>reine Funktion"]
    ui["Oberfläche<br/>React"] -->|"Antworten"| engine
    engine --> ergebnis["Ergebnis<br/>und Report"]
    ui <--> speicher[/"IndexedDB<br/>und Datei"/]
    plan[/"Netzplan aus dem<br/>TI Visualizer"/] --> ui
```

| Entscheidung                                   | Vorteil                                                       | Preis dafür                                            |
| ---------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------ |
| Nur Browser, kein Backend                      | Kundendaten verlassen das Gerät nicht                         | Kein gemeinsames Arbeiten an einer Prüfung             |
| Fragen und Regeln als YAML                     | Ein neues Modul braucht keine Änderung am Code                | Schema muss mitgepflegt werden                         |
| Getrennte Urteile für Projektstart und Go-Live | Ein Projekt kann starten, obwohl zum Go-Live noch etwas fehlt | Jede Regel muss einem der beiden zugeordnet sein       |
| Kein Prozentwert                               | Ein einzelner Blocker wird nicht verdeckt                     | Prüfungen lassen sich nicht über eine Zahl vergleichen |

**Tech-Stack:** TypeScript 6, React 19, Zustand, Zod, Vite 8, Vitest, Playwright, GitHub Actions

Mehr dazu: [Konzept](docs/konzept.md)

## Entwicklung

Voraussetzungen: [Node.js](https://nodejs.org/) 22 und [pnpm](https://pnpm.io/). Eine `.env`-Datei ist nicht nötig.

```bash
git clone https://github.com/jurie2000/ehealth-readiness.git
cd ehealth-readiness
pnpm install
pnpm dev
```

Danach öffnet <http://localhost:5173> die App. `pnpm build` erzeugt statische Dateien in `dist/`, die jeder Webserver ausliefern kann.

Tests ausführen:

```bash
pnpm test                                # Regeln, Katalog, Report, Oberfläche
pnpm exec playwright install chromium    # einmalig
pnpm e2e                                 # Ablauf und Barrierefreiheit im Browser
```

<details>
<summary><b>Fragen ändern oder ein Modul ergänzen</b></summary>

Fragen, Regeln und Maßnahmen stehen als YAML in `katalog/<modul>/`. Ein neuer Ordner mit einer `modul.yaml` und weiteren YAML-Dateien voller Fragen ergibt ein neues Modul. Das Schema in `src/katalog/schema.ts` weist fehlerhafte Einträge beim Build mit einer Meldung ab.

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

</details>

<details>
<summary><b>Belege mit SpecRagify prüfen</b></summary>

`pnpm check:belege` vergleicht jede gematik-Anforderung im Katalog über den MCP-Server SpecRagify mit dem dort geladenen Stand. Das Skript meldet neue Revisionen, neue Dokumentversionen und entfallene Anforderungen. Es sendet nur Anforderungs-IDs, nie Kundendaten. SpecRagify ist noch nicht öffentlich, für die App selbst wird es nicht gebraucht.

```bash
# Startet SpecRagify als Docker-Container
pnpm check:belege

# Nutzt einen laufenden Server
SPECRAGIFY_URL=http://localhost:8080/mcp pnpm check:belege
```

Verlangt der Server ein Token, kommt es in `SPECRAGIFY_TOKEN`.

</details>

## Datenschutz

Es gibt kein Backend und kein Tracking. Antworten liegen nur im Browser (IndexedDB) und in Dateien, die du selbst speicherst. Gib keine Patientendaten, Passwörter oder PINs ein.

## Grenzen

- Schweregrade und Vorläufe sind Schätzwerte und müssen mit echten Projekten abgeglichen werden.
- Der Katalog ist fachlich und rechtlich noch nicht abgenommen. Das Ergebnis ersetzt keine Rechtsberatung und keine Prüfung durch den Anbieter.
- Der Readiness-Check ist kein Angebot der gematik. Der Katalog enthält nur Verweise auf deren Spezifikationen, keinen Originaltext.

## Mitwirken

Fehler und Ideen bitte als [Issue](https://github.com/jurie2000/ehealth-readiness/issues) melden. Die nächsten Schritte stehen im [Konzept](docs/konzept.md#nächste-schritte).

## Lizenz

[MIT](LICENSE) © 2026 Justin Riedel

## Autor

Justin Riedel · [GitHub](https://github.com/jurie2000) · [LinkedIn](https://linkedin.com/in/contact-riedel) · [contact.jriedel@gmail.com](mailto:contact.jriedel@gmail.com)
