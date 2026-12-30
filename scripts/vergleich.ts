import { z } from "zod";

export interface Beleg {
  id: string;
  dokument: string;
  version: string;
}

const antwortSchema = z.object({
  treffer: z.array(
    z.object({
      afo_id: z.string(),
      quelle: z.object({ dokument: z.string(), version: z.string() }),
    }),
  ),
});

/** `A_23370-01` wird zu `A_23370`, damit SpecRagify die höchste Revision liefert. */
export const ohneRevision = (id: string): string =>
  id.replace(/(A_\d+)-\d+$/, "$1");

/** Vergleicht einen Beleg des Katalogs mit der Antwort von `get_afo`. Leere Liste heißt aktuell. */
export function vergleiche(
  beleg: Beleg,
  antwort: { text: string; fehler: boolean },
): string[] {
  if (antwort.fehler) {
    // Nur diese Meldung heißt „entfallen“, alles andere ist eine Störung
    if (antwort.text.startsWith("Keine Fundstelle"))
      return ["steht in keinem geladenen Dokument mehr"];
    throw new Error(`SpecRagify: ${antwort.text.slice(0, 200)}`);
  }
  const { treffer } = antwortSchema.parse(JSON.parse(antwort.text));
  const t =
    treffer.find((x) => x.quelle.dokument === beleg.dokument) ?? treffer[0];
  if (!t) return ["steht in keinem geladenen Dokument mehr"];
  const befunde: string[] = [];
  if (t.afo_id !== beleg.id) befunde.push(`neue Revision ${t.afo_id}`);
  if (t.quelle.dokument !== beleg.dokument)
    befunde.push(`steht jetzt in ${t.quelle.dokument}`);
  else if (t.quelle.version !== beleg.version)
    befunde.push(`${beleg.dokument} jetzt in Version ${t.quelle.version}`);
  return befunde;
}
