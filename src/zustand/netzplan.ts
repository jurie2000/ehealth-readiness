import { z } from "zod";
import type { Profilfeld } from "../katalog/schema.ts";

/** Obergrenze des TI Visualizers für seine Dateien. */
export const MAX_NETZPLAN = 1_048_576;

// Nur was für das Profil nötig ist. Alles andere in der Datei wird ignoriert.
const karte = z.object({
  kind: z.string(),
  institution: z.string().optional(),
});
const geraet = z.object({
  id: z.string(),
  type: z.string(),
  label: z.string().max(200).optional(),
  position: z.object({ x: z.number(), y: z.number() }),
  cards: z.array(karte).optional(),
});
const anschluss = z.object({ node: z.string(), port: z.string() });
const zone = z.object({
  label: z.string().optional(),
  area: z.object({
    x: z.number(),
    y: z.number(),
    w: z.number(),
    h: z.number(),
  }),
  kind: z.string().optional(),
  facility: z.string().optional(),
});
const topologie = z.object({
  name: z.string().max(200),
  nodes: z.array(geraet).max(500),
  edges: z.array(z.object({ ends: z.tuple([anschluss, anschluss]) })).max(2000),
  zones: z.array(zone).max(50).default([]),
});
type Topologie = z.infer<typeof topologie>;
type Geraet = z.infer<typeof geraet>;
type Zone = z.infer<typeof zone>;

export type Profilwerte = Record<string, string | string[]>;
export type Netzplan =
  { ok: true; name: string; werte: Profilwerte } | { ok: false; grund: string };

const EINRICHTUNG: Record<string, string> = {
  oid_praxis_arzt: "praxis",
  oid_zahnarztpraxis: "praxis",
  oid_praxis_psychotherapeut: "praxis",
  oid_krankenhaus: "klinik",
  "oid_institution-vorsorge-reha": "reha",
  oid_oeffentliche_apotheke: "apotheke",
  oid_krankenhausapotheke: "apotheke",
  "oid_institution-pflege": "andere",
  "oid_institution-geburtshilfe": "andere",
  "oid_praxis-physiotherapeut": "andere",
};
const PRIMAERSYSTEME = ["pvs", "kis", "avs", "pflege"];
/** Gerät oder Dienst im Plan und die Anwendung, die es belegt. */
const ANWENDUNG: Record<string, string> = {
  vsdm: "vsdm",
  vsdm2: "vsdm",
  erp: "erezept",
  kk: "eau",
  epa: "epa",
  kimcm: "kim",
};

/** Der Wert, wenn alle gleich sind. Bei Widerspruch bleibt das Feld offen. */
const eindeutig = (werte: (string | undefined)[]): string | undefined =>
  new Set(werte).size === 1 ? werte[0] : undefined;

const istRechenzentrum = (z: Zone) =>
  z.facility === "rechenzentrum" || /^rechenzentrum/i.test(z.label ?? "");

const liegtIn = ({ position: p }: Geraet, { area: a }: Zone) =>
  p.x >= a.x && p.x <= a.x + a.w && p.y >= a.y && p.y <= a.y + a.h;

function einrichtung(t: Topologie): string | undefined {
  const institutionen = t.nodes
    .flatMap((n) => n.cards ?? [])
    .filter((k) => (k.kind === "smcb" || k.kind === "hsmb") && k.institution)
    .map((k) => EINRICHTUNG[k.institution ?? ""]);
  if (institutionen.length) {
    const art = eindeutig(institutionen);
    return art === "praxis" && /\bMVZ\b/.test(t.name) ? "mvz" : art;
  }
  // Ein PVS allein sagt nicht, ob es eine Praxis oder ein MVZ ist
  const system: Record<string, string> = {
    kis: "klinik",
    avs: "apotheke",
    pflege: "andere",
  };
  return eindeutig(
    t.nodes
      .filter((n) => PRIMAERSYSTEME.includes(n.type))
      .map((n) => system[n.type]),
  );
}

function tiZugang(t: Topologie): string | undefined {
  const rechenzentren = t.zones.filter(istRechenzentrum);
  return eindeutig(
    t.nodes.flatMap((n) => {
      // „hskon“ heißt das TI-Gateway in älteren Dateien
      if (n.type === "gateway" || n.type === "hskon") return ["gateway"];
      if (n.type !== "kon") return [];
      return [
        rechenzentren.some((z) => liegtIn(n, z)) ? "kon_gehostet" : "kon",
      ];
    }),
  );
}

/** Läuft das Primärsystem in der Cloud oder auf einem Gerät vor Ort? */
function betrieb(t: Topologie): string | undefined {
  const typ = new Map(t.nodes.map((n) => [n.id, n.type]));
  const orte: Record<string, string> = {
    cloud: "cloud",
    pc: "lokal",
    server: "lokal",
  };
  return eindeutig(
    t.edges.flatMap(({ ends: [a, b] }) =>
      [
        [a, b],
        [b, a],
      ].flatMap(([von, zu]) =>
        von?.port === "host" &&
        zu &&
        PRIMAERSYSTEME.includes(typ.get(von.node) ?? "")
          ? [orte[typ.get(zu.node) ?? ""]]
          : [],
      ),
    ),
  );
}

function werteAus(t: Topologie): Profilwerte {
  const typen = new Set(t.nodes.map((n) => n.type));
  const terminals = t.nodes.filter((n) => n.type === "kt").length;
  const gebaeude = t.zones.filter(
    (z) => z.kind === "gebaeude" && !istRechenzentrum(z),
  ).length;
  const roh: Record<string, string | string[] | undefined> = {
    einrichtung: einrichtung(t),
    standorte: gebaeude ? String(gebaeude) : undefined,
    kartenterminals: terminals ? String(terminals) : undefined,
    ti_zugang: tiZugang(t),
    pvs_name: eindeutig(
      t.nodes
        .filter((n) => PRIMAERSYSTEME.includes(n.type))
        .map((n) => n.label?.trim()),
    ),
    pvs_betrieb: betrieb(t),
    leser: [
      ...(terminals ? ["ehkt"] : []),
      ...(typen.has("leser") ? ["usb"] : []),
    ],
    hausbesuche: typen.has("mobil") || typen.has("mkt") ? "ja" : undefined,
    mobil: typen.has("mobil") || typen.has("tab") ? "ja" : undefined,
    cloud: betrieb(t) === "cloud" ? "ja" : undefined,
    anwendungen: [...new Set([...typen].flatMap((x) => ANWENDUNG[x] ?? []))],
  };
  return Object.fromEntries(
    Object.entries(roh).filter((e): e is [string, string | string[]] =>
      Boolean(e[1]?.length),
    ),
  );
}

/** Liest eine `.tiv.json` aus dem TI Visualizer. Der Plan wird nicht gespeichert. */
export function liesNetzplan(text: string): Netzplan {
  let roh: unknown;
  try {
    roh = JSON.parse(text);
  } catch {
    return { ok: false, grund: "Die Datei ist kein gültiges JSON." };
  }
  const kopf = z
    .object({ format: z.literal("ti-visualizer"), schemaVersion: z.unknown() })
    .safeParse(roh);
  if (!kopf.success)
    return { ok: false, grund: "Das ist kein Netzplan aus dem TI Visualizer." };
  if (kopf.data.schemaVersion !== 1)
    return {
      ok: false,
      grund:
        "Der Netzplan stammt aus einer Version des TI Visualizers, die diese App nicht kennt.",
    };
  const r = z.object({ topology: topologie }).safeParse(roh);
  if (!r.success)
    return {
      ok: false,
      grund: "Der Netzplan ist beschädigt oder unvollständig.",
    };
  const t = r.data.topology;
  return { ok: true, name: t.name, werte: werteAus(t) };
}

/** Füllt nur leere Felder des Profils und nennt, was übernommen wurde. */
export function belegeVor(
  felder: Profilfeld[],
  profil: Profilwerte,
  werte: Profilwerte,
): { profil: Profilwerte; uebernommen: string[]; behalten: string[] } {
  const neu = { ...profil };
  const uebernommen: string[] = [];
  const behalten: string[] = [];
  for (const f of felder) {
    const erlaubt = (w: string) =>
      !("optionen" in f) || f.optionen.some((o) => o.wert === w);
    let plan = werte[f.id];
    // Nur das Modul ISiK unterscheidet Reha-Kliniken von Krankenhäusern
    if (plan === "reha" && !erlaubt(plan)) plan = "klinik";
    const wert = Array.isArray(plan) ? plan.filter(erlaubt) : plan;
    if (!wert?.length || (typeof wert === "string" && !erlaubt(wert))) continue;
    const alt = profil[f.id];
    if (!alt?.length) {
      neu[f.id] = wert;
      uebernommen.push(f.frage);
    } else if (
      [...[alt].flat()].sort().join() !== [...[wert].flat()].sort().join()
    )
      behalten.push(f.frage);
  }
  return { profil: neu, uebernommen, behalten };
}
