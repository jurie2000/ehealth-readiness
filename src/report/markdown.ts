import type { Assessment } from "../engine/assessment.ts";
import type { Ergebnis } from "../engine/bewerten.ts";
import { deutsch } from "../engine/datum.ts";
import type { Modul } from "../katalog/schema.ts";
import { befund, fazit, ROLLE, STATUS, TOR, URTEIL } from "../texte.ts";

/** Freitext darf im Report weder Markdown noch HTML auslösen. */
export const maskiere = (text: string): string =>
  text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\\`*_{}[\]()<>#+!|~&-]/g, "\\$&");

const zeile = (zellen: string[]) => `| ${zellen.join(" | ")} |`;

export function alsMarkdown(
  modul: Modul,
  a: Assessment,
  e: Ergebnis,
  pruefdatum: string,
): string {
  const termin = (t: string) => (t ? deutsch(t) : "Termin offen");
  return [
    `# ${maskiere(a.kunde || "Ohne Kundenname")}: ${modul.titel}`,
    `Prüfdatum ${deutsch(pruefdatum)}, Katalog ${modul.version}, ${e.beantwortet} von ${e.gesamt} Fragen beantwortet.`,
    "## Zusammenfassung",
    fazit(e),
    (["projektstart", "go_live"] as const)
      .map(
        (t) =>
          `- **${TOR[t]}, ${termin(a.termine[t])}:** ${URTEIL[e.tore[t].urteil].text} (${befund(e.tore[t].zahlen)})`,
      )
      .join("\n"),
    "## Bewertung je Bereich",
    [
      zeile(["Bereich", "Status", "Befund"]),
      "|---|---|---|",
      ...e.bereiche.map((b) =>
        zeile([b.titel, STATUS[b.status], befund(b.zahlen)]),
      ),
    ].join("\n"),
    "## Maßnahmenplan",
    e.aufgaben.length
      ? [
          zeile([
            "Status",
            "Maßnahme",
            "Verantwortlich",
            "Vor",
            "Beginn bis",
            "Notiz",
          ]),
          "|---|---|---|---|---|---|",
          ...e.aufgaben.map((x) =>
            zeile([
              STATUS[x.status],
              `${x.status === "ungeklaert" ? "Klären: " : ""}${x.frage.massnahme.text} (${x.frage.id})`,
              ROLLE[x.frage.massnahme.verantwortlich],
              TOR[x.tor],
              x.spaetesterBeginn
                ? `${deutsch(x.spaetesterBeginn)}${x.gefaehrdet ? ", Termin gefährdet" : ""}`
                : "offen",
              maskiere(a.notizen[x.frage.id] ?? ""),
            ]),
          ),
        ].join("\n")
      : "Keine Maßnahmen nötig.",
    "Vorläufe sind Schätzwerte. Der Report ersetzt keine Rechtsberatung und keine Prüfung durch den Anbieter.",
    "Bestätigt durch: ______________________  Datum: ______________",
    "",
  ].join("\n\n");
}
