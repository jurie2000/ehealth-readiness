import { z } from "zod";

const kennung = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]*$/);
const datum = z.iso.date();

export const antwortSchema = z.enum(["ja", "teilweise", "nein", "weiss_nicht"]);
export const torSchema = z.enum(["projektstart", "go_live"]);

/** Wenige feste Operatoren, freier Code ist im Katalog nicht erlaubt. */
const bedingungSchema = z.union([
  z.strictObject({ profil: kennung, ist: z.array(z.string()).min(1) }),
  z.strictObject({ termin: torSchema, ab: datum }),
]);

const regelSchema = z.discriminatedUnion("status", [
  z.strictObject({
    antwort: antwortSchema.exclude(["weiss_nicht"]),
    status: z.literal("gruen"),
    wenn: bedingungSchema.optional(),
  }),
  z.strictObject({
    antwort: antwortSchema.exclude(["weiss_nicht"]),
    status: z.enum(["rot", "gelb"]),
    tor: torSchema,
    wenn: bedingungSchema.optional(),
  }),
]);

const quelleSchema = z.discriminatedUnion("typ", [
  z.strictObject({
    typ: z.literal("afo"),
    id: z.string().regex(/^[A-Z0-9-]*A_\d+(-\d+)?$/),
    dokument: z.string().regex(/^gem[A-Za-z]+_[\w-]+$/),
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
  }),
  z.strictObject({
    typ: z.literal("kapitel"),
    dokument: z.string().regex(/^gem[A-Za-z]+_[\w-]+$/),
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    kapitel: z.string().regex(/^\d+(\.\d+)*$/),
    titel: z.string().min(1),
  }),
  z.strictObject({
    typ: z.literal("web"),
    titel: z.string().min(1),
    url: z.url({ protocol: /^https$/ }),
  }),
  z.strictObject({ typ: z.literal("best_practice") }),
]);

const frageSchema = z
  .strictObject({
    id: kennung,
    frage: z.string().min(1),
    hilfe: z.string().min(1),
    antworten: z.array(antwortSchema).min(2),
    antwort_texte: z.partialRecord(antwortSchema, z.string()).optional(),
    sichtbar_wenn: bedingungSchema.optional(),
    bewertung: z.array(regelSchema).min(1),
    massnahme: z.strictObject({
      text: z.string().min(1),
      verantwortlich: z.enum([
        "kunde",
        "it_dienstleister",
        "pvs_hersteller",
        "consultant",
      ]),
      vorlauf_tage: z.int().min(0),
    }),
    quellen: z.array(quelleSchema).min(1),
    geprueft_am: datum,
  })
  .superRefine((f, ctx) => {
    if (!f.antworten.includes("weiss_nicht"))
      ctx.addIssue(`${f.id}: „weiss_nicht“ muss immer möglich sein`);
    for (const a of f.antworten)
      // Ohne Auffangregel bliebe eine Antwort je nach Profil ohne Status
      if (
        a !== "weiss_nicht" &&
        !f.bewertung.some((r) => r.antwort === a && !r.wenn)
      )
        ctx.addIssue(`${f.id}: Antwort „${a}“ hat keine Regel ohne Bedingung`);
    for (const r of f.bewertung)
      if (!f.antworten.includes(r.antwort))
        ctx.addIssue(`${f.id}: Regel für unbekannte Antwort „${r.antwort}“`);
  });

const option = z.strictObject({ wert: z.string().min(1), text: z.string() });
const profilfeldSchema = z.discriminatedUnion("typ", [
  z.strictObject({
    id: kennung,
    frage: z.string(),
    typ: z.enum(["auswahl", "mehrfach"]),
    optionen: z.array(option).min(2),
  }),
  z.strictObject({
    id: kennung,
    frage: z.string(),
    typ: z.enum(["text", "zahl"]),
  }),
]);

export const kopfSchema = z.strictObject({
  id: kennung,
  titel: z.string().min(1),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  beschreibung: z.string().min(1),
  profil: z.array(profilfeldSchema),
  bereiche: z
    .array(z.strictObject({ id: kennung, titel: z.string(), kurz: z.string() }))
    .min(1),
});

export const modulSchema = kopfSchema
  .extend({ fragen: z.array(frageSchema.safeExtend({ bereich: kennung })) })
  .superRefine((m, ctx) => {
    const ids = m.fragen.map((f) => f.id);
    for (const id of ids.filter((x, i) => ids.indexOf(x) !== i))
      ctx.addIssue(`Frage ${id} gibt es doppelt`);
    for (const f of m.fragen) {
      if (!m.bereiche.some((b) => b.id === f.bereich))
        ctx.addIssue(`${f.id}: Bereich ${f.bereich} fehlt in modul.yaml`);
      for (const b of [f.sichtbar_wenn, ...f.bewertung.map((r) => r.wenn)]) {
        if (!b || !("profil" in b)) continue;
        const feld = m.profil.find((p) => p.id === b.profil);
        const werte =
          feld && "optionen" in feld ? feld.optionen.map((o) => o.wert) : [];
        for (const w of b.ist)
          if (!werte.includes(w))
            ctx.addIssue(`${f.id}: Profil ${b.profil} kennt „${w}“ nicht`);
      }
    }
  });

export type Antwort = z.infer<typeof antwortSchema>;
export type Tor = z.infer<typeof torSchema>;
export type Bedingung = z.infer<typeof bedingungSchema>;
export type Quelle = z.infer<typeof quelleSchema>;
export type Modul = z.infer<typeof modulSchema>;
export type Frage = Modul["fragen"][number];
export type Profilfeld = Modul["profil"][number];
