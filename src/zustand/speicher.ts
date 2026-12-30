import { createStore, del, set, values, type UseStore } from "idb-keyval";
import { assessmentSchema, type Assessment } from "../engine/assessment.ts";

let db: UseStore | undefined;
const holeDb = () => (db ??= createStore("ehealth-readiness", "assessments"));

export const speichere = (a: Assessment): Promise<void> =>
  set(a.id, a, holeDb());
export const loesche = (id: string): Promise<void> => del(id, holeDb());

/** Unlesbare Einträge werden gezählt und bleiben unangetastet. */
export async function ladeAlle(): Promise<{
  liste: Assessment[];
  unlesbar: number;
}> {
  const roh: unknown[] = await values(holeDb());
  const liste = roh.flatMap((x) => {
    const r = assessmentSchema.safeParse(x);
    return r.success ? [r.data] : [];
  });
  return { liste, unlesbar: roh.length - liste.length };
}
