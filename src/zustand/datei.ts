import {
  assessmentSchema,
  FORMAT,
  type Assessment,
} from "../engine/assessment.ts";
import type { Modul } from "../katalog/schema.ts";

export const MAX_BYTES = 1_000_000;

export type Gelesen =
  { ok: true; assessment: Assessment } | { ok: false; grund: string };

export function lies(text: string, module: Modul[]): Gelesen {
  let roh: unknown;
  try {
    roh = JSON.parse(text);
  } catch {
    return { ok: false, grund: "Die Datei ist kein gültiges JSON." };
  }
  if (
    typeof roh !== "object" ||
    !roh ||
    !("format" in roh) ||
    roh.format !== FORMAT
  )
    return { ok: false, grund: "Das ist keine Readiness-Datei." };
  if (!("schemaVersion" in roh) || roh.schemaVersion !== 1)
    return {
      ok: false,
      grund: "Die Datei stammt aus einer anderen Version dieser App.",
    };
  const r = assessmentSchema.safeParse(roh);
  if (!r.success)
    return { ok: false, grund: "Die Datei ist beschädigt oder unvollständig." };
  if (!module.some((m) => m.id === r.data.modul))
    return {
      ok: false,
      grund: `Das Modul „${r.data.modul}“ gibt es in dieser App nicht.`,
    };
  return { ok: true, assessment: r.data };
}

export const dateiname = (a: Assessment, endung: string): string => {
  const kunde = a.kunde
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return `${kunde || "readiness"}-${a.geaendertAm.slice(0, 10)}${endung}`;
};

export function herunterladen(name: string, inhalt: string, typ: string): void {
  const url = URL.createObjectURL(new Blob([inhalt], { type: typ }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
