import type { Ergebnis, Status, Urteil, Zahlen } from "./engine/bewerten.ts";
import type { Antwort, Frage, Quelle, Tor } from "./katalog/schema.ts";

export const ANTWORT: Record<Antwort, string> = {
  ja: "Ja",
  teilweise: "Teilweise",
  nein: "Nein",
  weiss_nicht: "Weiß nicht",
};
export const antwortText = (f: Frage, a: Antwort): string =>
  f.antwort_texte?.[a] ?? ANTWORT[a];

export const STATUS: Record<Status, string> = {
  rot: "Rot",
  ungeklaert: "Ungeklärt",
  gelb: "Gelb",
  gruen: "Grün",
};
export const URTEIL: Record<Urteil, { text: string; status: Status }> = {
  nicht_startklar: { text: "Nicht startklar", status: "rot" },
  klaerung_noetig: { text: "Klärung nötig", status: "ungeklaert" },
  mit_auflagen: { text: "Startklar mit Auflagen", status: "gelb" },
  startklar: { text: "Startklar", status: "gruen" },
};
export const TOR: Record<Tor, string> = {
  projektstart: "Projektstart",
  go_live: "Go-Live",
};
export const ROLLE: Record<Frage["massnahme"]["verantwortlich"], string> = {
  kunde: "Kunde",
  it_dienstleister: "IT-Dienstleister",
  pvs_hersteller: "PVS-Hersteller",
  consultant: "Consultant",
};

export const befund = (z: Zahlen): string =>
  [
    z.rot && `${z.rot} Blocker`,
    z.ungeklaert && `${z.ungeklaert} ungeklärt`,
    z.gelb && (z.gelb === 1 ? "1 Risiko" : `${z.gelb} Risiken`),
  ]
    .filter(Boolean)
    .join(", ") || "Alles erfüllt";

export function fazit({ tore }: Pick<Ergebnis, "tore">): string {
  if (tore.projektstart.urteil === "nicht_startklar")
    return "Das Projekt kann noch nicht starten.";
  if (tore.projektstart.urteil === "klaerung_noetig")
    return "Vor dem Projektstart sind noch Fragen offen.";
  return {
    nicht_startklar:
      "Das Projekt kann starten, der Go-Live ist noch blockiert.",
    klaerung_noetig:
      "Das Projekt kann starten, für den Go-Live fehlen Antworten.",
    mit_auflagen: "Der Umstieg ist möglich, einige Risiken bleiben.",
    startklar: "Der Umstieg kann wie geplant stattfinden.",
  }[tore.go_live.urteil];
}

export function quelle(q: Quelle): { text: string; url?: string } {
  switch (q.typ) {
    case "best_practice":
      return { text: "Best Practice" };
    case "web":
      return { text: q.titel, url: q.url };
    default: {
      const art = q.dokument.split("_")[0] ?? "";
      const basis = `https://gemspec.gematik.de/docs/${art}/${q.dokument}/${q.dokument}_V${q.version}/`;
      return q.typ === "afo"
        ? { text: `${q.dokument}, ${q.id}`, url: `${basis}#${q.id}` }
        : { text: q.titel, url: `${basis}#${q.kapitel}` };
    }
  }
}
