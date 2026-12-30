import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import { kopfSchema, modulSchema, type Modul } from "./schema.ts";

const lies = (pfad: string): unknown => parse(readFileSync(pfad, "utf8"));

/** Liest einen Katalogordner: modul.yaml und je Bereich eine Datei `<bereich>.yaml`. */
export function ladeModul(ordner: string): Modul {
  const pruefe = <T>(schema: z.ZodType<T>, wert: unknown): T => {
    const r = schema.safeParse(wert);
    if (!r.success)
      throw new Error(`Katalog ${ordner}:\n${z.prettifyError(r.error)}`);
    return r.data;
  };
  const kopf = pruefe(kopfSchema, lies(join(ordner, "modul.yaml")));
  const fragen = kopf.bereiche.flatMap((b) =>
    pruefe(
      z.array(z.record(z.string(), z.unknown())),
      lies(join(ordner, `${b.id}.yaml`)),
    ).map((f) => ({ ...f, bereich: b.id })),
  );
  return pruefe(modulSchema, { ...kopf, fragen });
}

/** Jeder Unterordner ist ein Modul. */
export function ladeKatalog(wurzel: string): Modul[] {
  const module = readdirSync(wurzel, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => ladeModul(join(wurzel, e.name)));
  const ids = module.map((m) => m.id);
  if (new Set(ids).size !== ids.length)
    throw new Error(`Modul-ID doppelt vergeben: ${ids.join(", ")}`);
  return module;
}
