import type {
  Antwort,
  Bedingung,
  Frage,
  Modul,
  Tor,
} from "../katalog/schema.ts";
import type { Assessment } from "./assessment.ts";
import { tageZurueck } from "./datum.ts";

export type Status = "rot" | "ungeklaert" | "gelb" | "gruen";
export type Urteil =
  "nicht_startklar" | "klaerung_noetig" | "mit_auflagen" | "startklar";

/** Reihenfolge vom schlechtesten zum besten Status. */
export const RANG: Record<Status, number> = {
  rot: 0,
  ungeklaert: 1,
  gelb: 2,
  gruen: 3,
};

export type Zahlen = Record<Status, number>;

export interface FrageErgebnis {
  frage: Frage;
  antwort: Antwort | undefined;
  status: Status;
  /** Fehlt bei Grün. Bei ungeklärten Fragen das Tor der schlechtesten möglichen Antwort. */
  tor: Tor | undefined;
  /** Ungeklärt, und eine mögliche Antwort wäre ein Blocker. */
  blockerMoeglich: boolean;
}

export interface Aufgabe {
  frage: Frage;
  status: Exclude<Status, "gruen">;
  tor: Tor;
  /** Fehlt, solange der Termin des Tors fehlt. */
  spaetesterBeginn: string | undefined;
  gefaehrdet: boolean;
}

export interface Ergebnis {
  fragen: FrageErgebnis[];
  bereiche: {
    id: string;
    titel: string;
    kurz: string;
    status: Status;
    zahlen: Zahlen;
    beantwortet: number;
    gesamt: number;
  }[];
  tore: Record<Tor, { urteil: Urteil; zahlen: Zahlen }>;
  aufgaben: Aufgabe[];
  /** Fragen mit einer Antwort, auch „Weiß nicht“. */
  beantwortet: number;
  gesamt: number;
}

type Eingabe = Pick<Assessment, "profil" | "termine" | "antworten">;

const eigener = <T>(o: Record<string, T>, k: string): T | undefined =>
  Object.hasOwn(o, k) ? o[k] : undefined;

/** `undefined`, solange das Profil die Bedingung nicht entscheidet. */
function erfuellt(b: Bedingung, e: Eingabe): boolean | undefined {
  if ("termin" in b) {
    const t = e.termine[b.termin];
    return t ? t >= b.ab : undefined;
  }
  const wert = eigener(e.profil, b.profil);
  if (wert === undefined || wert.length === 0) return undefined;
  return [wert].flat().some((w) => b.ist.includes(w));
}

/** Bei offenem Profil bleibt eine Frage sichtbar, damit nichts still verschwindet. */
export const sichtbareFragen = (modul: Modul, e: Eingabe): Frage[] =>
  modul.fragen.filter(
    (f) => !f.sichtbar_wenn || erfuellt(f.sichtbar_wenn, e) !== false,
  );

function bewerteFrage(frage: Frage, e: Eingabe): FrageErgebnis {
  const roh = eigener(e.antworten, frage.id);
  const antwort = roh && frage.antworten.includes(roh) ? roh : undefined;
  // Ein fehlender Termin zählt wie der strengere Fall
  const regeln = frage.bewertung.filter(
    (r) => !r.wenn || erfuellt(r.wenn, e) !== false,
  );
  const regel = regeln.find((r) => r.antwort === antwort);
  if (regel)
    return {
      frage,
      antwort,
      status: regel.status,
      tor: regel.status === "gruen" ? undefined : regel.tor,
      blockerMoeglich: false,
    };
  // Je Antwort gilt nur die erste passende Regel
  const moeglich = frage.antworten
    .map((a) => regeln.find((r) => r.antwort === a))
    .filter((r) => r !== undefined)
    .filter((r) => r.status !== "gruen")
    .sort((a, b) => RANG[a.status] - RANG[b.status])[0];
  return {
    frage,
    antwort,
    status: "ungeklaert",
    tor: moeglich?.tor ?? "go_live",
    blockerMoeglich: moeglich?.status === "rot",
  };
}

function zaehle(fragen: FrageErgebnis[]): Zahlen {
  const z: Zahlen = { rot: 0, ungeklaert: 0, gelb: 0, gruen: 0 };
  for (const f of fragen) z[f.status]++;
  return z;
}

function urteile(fragen: FrageErgebnis[]): { urteil: Urteil; zahlen: Zahlen } {
  const zahlen = zaehle(fragen);
  const urteil = zahlen.rot
    ? "nicht_startklar"
    : fragen.some((f) => f.blockerMoeglich)
      ? "klaerung_noetig"
      : zahlen.gelb || zahlen.ungeklaert
        ? "mit_auflagen"
        : "startklar";
  return { urteil, zahlen };
}

/** Bewertet ein Assessment. `pruefdatum` kommt von außen, damit Ergebnisse wiederholbar sind. */
export function bewerte(
  modul: Modul,
  e: Eingabe,
  pruefdatum: string,
): Ergebnis {
  const fragen = sichtbareFragen(modul, e).map((f) => bewerteFrage(f, e));
  const aufgaben = fragen
    .flatMap((f): Aufgabe[] => {
      if (f.status === "gruen" || !f.tor) return [];
      const termin = e.termine[f.tor];
      const beginn = termin
        ? tageZurueck(termin, f.frage.massnahme.vorlauf_tage)
        : undefined;
      return [
        {
          frage: f.frage,
          status: f.status,
          tor: f.tor,
          spaetesterBeginn: beginn,
          gefaehrdet: beginn !== undefined && beginn < pruefdatum,
        },
      ];
    })
    .sort(
      (a, b) =>
        Number(a.tor === "go_live") - Number(b.tor === "go_live") ||
        RANG[a.status] - RANG[b.status] ||
        (a.spaetesterBeginn ?? "").localeCompare(b.spaetesterBeginn ?? ""),
    );
  return {
    fragen,
    bereiche: modul.bereiche.flatMap((b) => {
      const eigene = fragen.filter((f) => f.frage.bereich === b.id);
      if (!eigene.length) return [];
      const zahlen = zaehle(eigene);
      const status = (Object.keys(RANG) as Status[]).find((s) => zahlen[s]);
      return [
        {
          ...b,
          status: status ?? "gruen",
          zahlen,
          beantwortet: eigene.filter((f) => f.antwort).length,
          gesamt: eigene.length,
        },
      ];
    }),
    tore: {
      projektstart: urteile(fragen.filter((f) => f.tor === "projektstart")),
      // Was den Start sperrt, sperrt auch den Go-Live
      go_live: urteile(fragen),
    },
    aufgaben,
    beantwortet: fragen.filter((f) => f.antwort).length,
    gesamt: fragen.length,
  };
}
