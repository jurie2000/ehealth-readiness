import { z } from "zod";
import { antwortSchema } from "../katalog/schema.ts";

export const FORMAT = "ehealth-readiness";
const text = z.string().max(2000);

/** Inhalt einer `.readiness.json`. Unbekannte Felder werden abgelehnt. */
export const assessmentSchema = z.strictObject({
  format: z.literal(FORMAT),
  schemaVersion: z.literal(1),
  id: z.uuid(),
  modul: z.string().max(100),
  katalogVersion: z.string().max(20),
  geaendertAm: z.iso.datetime(),
  kunde: z.string().max(200),
  termine: z.strictObject({
    projektstart: z.union([z.iso.date(), z.literal("")]),
    go_live: z.union([z.iso.date(), z.literal("")]),
  }),
  profil: z.record(z.string().max(100), z.union([text, z.array(text).max(50)])),
  antworten: z.record(z.string().max(100), antwortSchema),
  notizen: z.record(z.string().max(100), text),
});

export type Assessment = z.infer<typeof assessmentSchema>;
